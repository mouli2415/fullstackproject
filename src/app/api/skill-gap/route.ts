import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeSkillGap } from "@/lib/skillGap";
import { computeReadiness } from "@/lib/readiness";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));
    const driveId = Number(searchParams.get("driveId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return NextResponse.json({ error: "Valid driveId is required" }, { status: 400 });
    }

    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const drive = await prisma.recruitmentDrive.findUnique({
      where: { id: driveId },
      include: { company: true, requirements: { include: { skill: true } } },
    });
    if (!drive) {
      return NextResponse.json({ error: "Drive not found" }, { status: 404 });
    }

    const assessments = await prisma.assessmentResult.findMany({
      where: { studentId },
      orderBy: { takenAt: "desc" },
    });
    const latestScores: Record<number, number> = {};
    for (const a of assessments) {
      if (latestScores[a.skillId] === undefined) {
        latestScores[a.skillId] = a.score;
      }
    }

    const claims = await prisma.studentSkill.findMany({ where: { studentId } });
    const claimedLevels: Record<number, number> = {};
    for (const c of claims) {
      claimedLevels[c.skillId] = c.selfReportedLevel;
    }

    const rows = analyzeSkillGap(
      drive.requirements.map((r) => ({
        skillId: r.skillId,
        skillName: r.skill.name,
        requiredLevel: r.requiredLevel,
      })),
      latestScores,
      claimedLevels
    );

    const readiness = computeReadiness(rows);

    return NextResponse.json({
      student: { id: student.id, name: student.name },
      drive: { id: drive.id, company: drive.company.name, jobRole: drive.jobRole },
      rows,
      readiness,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not analyze skill gap" }, { status: 500 });
  }
}