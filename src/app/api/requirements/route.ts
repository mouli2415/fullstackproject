import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseFiniteNumber, parseId, parseJson } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const requirements = await prisma.driveRequirement.findMany({
      include: { skill: true, drive: { include: { company: true } } },
      orderBy: [{ driveId: "asc" }, { skillId: "asc" }],
    });
    return NextResponse.json(requirements);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load requirements", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can change requirements", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const driveId = parseId(body.driveId);
    const skillId = parseId(body.skillId);
    const requiredLevel = parseFiniteNumber(body.requiredLevel);

    if (!driveId) return jsonError("Valid driveId is required", 400);
    if (!skillId) return jsonError("Valid skillId is required", 400);
    if (requiredLevel === null || ![1, 2, 3].includes(requiredLevel)) {
      return jsonError("Level must be 1 (Beginner), 2 (Intermediate) or 3 (Advanced)", 400);
    }

    const drive = await prisma.recruitmentDrive.findUnique({ where: { id: driveId } });
    if (!drive) return jsonError("Drive not found", 404);
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) return jsonError("Skill not found", 404);

    const requirement = await prisma.driveRequirement.upsert({
      where: { driveId_skillId: { driveId, skillId } },
      update: { requiredLevel },
      create: { driveId, skillId, requiredLevel },
      include: { skill: true, drive: { include: { company: true } } },
    });
    return NextResponse.json(requirement, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not save requirement", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can change requirements", 403);

    const { searchParams } = new URL(request.url);
    const id = parseId(searchParams.get("id"));
    if (!id) return jsonError("Valid requirement id is required", 400);

    const existing = await prisma.driveRequirement.findUnique({ where: { id } });
    if (!existing) return jsonError("Requirement not found", 404);

    await prisma.driveRequirement.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error(error);
    return jsonError("Could not delete requirement", 500);
  }
}
