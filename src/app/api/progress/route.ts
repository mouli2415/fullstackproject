import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }

    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const assessments = await prisma.assessmentResult.findMany({
      where: { studentId },
      include: { skill: true },
      orderBy: { takenAt: "asc" },
    });

    const bySkill = new Map<
      number,
      { skillId: number; skillName: string; attempts: { score: number; takenAt: Date }[] }
    >();
    for (const a of assessments) {
      const entry = bySkill.get(a.skillId) ?? {
        skillId: a.skillId,
        skillName: a.skill.name,
        attempts: [],
      };
      entry.attempts.push({ score: a.score, takenAt: a.takenAt });
      bySkill.set(a.skillId, entry);
    }

    const skills = Array.from(bySkill.values()).map((s) => {
      const firstScore = s.attempts[0].score;
      const latestScore = s.attempts[s.attempts.length - 1].score;
      return {
        ...s,
        firstScore,
        latestScore,
        change: s.attempts.length > 1 ? latestScore - firstScore : null,
      };
    });

    const tasks = await prisma.preparationTask.findMany({ where: { studentId } });
    const done = tasks.filter((t) => t.status === "done").length;

    return NextResponse.json({
      student: { id: student.id, name: student.name },
      skills,
      tasks: { done, total: tasks.length },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load progress" }, { status: 500 });
  }
}