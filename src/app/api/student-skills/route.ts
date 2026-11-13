import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }

    const skills = await prisma.studentSkill.findMany({
      where: { studentId },
      include: { skill: true },
      orderBy: { skillId: "asc" },
    });
    return NextResponse.json(skills);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load skills" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const studentId = Number(body.studentId);
    const skillId = Number(body.skillId);
    const selfReportedLevel = Number(body.selfReportedLevel);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }
    if (!Number.isInteger(skillId) || skillId <= 0) {
      return NextResponse.json({ error: "Valid skillId is required" }, { status: 400 });
    }
    if (![1, 2, 3].includes(selfReportedLevel)) {
      return NextResponse.json({ error: "Level must be 1, 2 or 3" }, { status: 400 });
    }

    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }

    const saved = await prisma.studentSkill.upsert({
      where: { studentId_skillId: { studentId, skillId } },
      update: { selfReportedLevel },
      create: { studentId, skillId, selfReportedLevel },
      include: { skill: true },
    });
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save skill" }, { status: 500 });
  }
}