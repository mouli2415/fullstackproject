import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }

    const results = await prisma.assessmentResult.findMany({
      where: { studentId },
      include: { skill: true },
      orderBy: { takenAt: "desc" },
    });
    return NextResponse.json(results);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load assessments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const studentId = Number(body.studentId);
    const skillId = Number(body.skillId);
    const score = Number(body.score);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }
    if (!Number.isInteger(skillId) || skillId <= 0) {
      return NextResponse.json({ error: "Valid skillId is required" }, { status: 400 });
    }
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      return NextResponse.json(
        { error: "Score must be a whole number between 0 and 100" },
        { status: 400 }
      );
    }

    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }

    const result = await prisma.assessmentResult.create({
      data: { studentId, skillId, score },
      include: { skill: true },
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save assessment" }, { status: 500 });
  }
}