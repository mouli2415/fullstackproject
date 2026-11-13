import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const skills = await prisma.skill.findMany({
      orderBy: { name: "asc" },
    });
    return NextResponse.json(skills);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not load skills" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (name === "") {
      return NextResponse.json(
        { error: "Skill name is required" },
        { status: 400 }
      );
    }
    if (name.length > 50) {
      return NextResponse.json(
        { error: "Skill name must be 50 characters or less" },
        { status: 400 }
      );
    }

    const existing = await prisma.skill.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Skill "${existing.name}" already exists` },
        { status: 409 }
      );
    }

    const skill = await prisma.skill.create({ data: { name } });
    return NextResponse.json(skill, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not save skill" },
      { status: 500 }
    );
  }
}