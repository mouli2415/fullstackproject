import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    const requirements = await prisma.driveRequirement.findMany({
      include: { skill: true, drive: { include: { company: true } } },
      orderBy: [{ driveId: "asc" }, { skillId: "asc" }],
    });
    return NextResponse.json(requirements);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not load requirements" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the placement cell can change requirements" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const driveId = Number(body.driveId);
    const skillId = Number(body.skillId);
    const requiredLevel = Number(body.requiredLevel);

    if (!Number.isInteger(driveId) || driveId <= 0) {
      return NextResponse.json({ error: "Valid driveId is required" }, { status: 400 });
    }
    if (!Number.isInteger(skillId) || skillId <= 0) {
      return NextResponse.json({ error: "Valid skillId is required" }, { status: 400 });
    }
    if (![1, 2, 3].includes(requiredLevel)) {
      return NextResponse.json(
        { error: "Level must be 1 (Beginner), 2 (Intermediate) or 3 (Advanced)" },
        { status: 400 }
      );
    }

    const drive = await prisma.recruitmentDrive.findUnique({ where: { id: driveId } });
    if (!drive) {
      return NextResponse.json({ error: "Drive not found" }, { status: 404 });
    }
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }

    const requirement = await prisma.driveRequirement.upsert({
      where: { driveId_skillId: { driveId, skillId } },
      update: { requiredLevel },
      create: { driveId, skillId, requiredLevel },
      include: { skill: true, drive: { include: { company: true } } },
    });

    return NextResponse.json(requirement, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not save requirement" },
      { status: 500 }
    );
  }
}