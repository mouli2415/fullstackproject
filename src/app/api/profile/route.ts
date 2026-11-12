import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const profiles = await prisma.studentProfile.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(profiles);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not load profiles" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const cgpa = Number(body.cgpa);
    const activeBacklogs = Number(body.activeBacklogs);

    if (name === "") {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      return NextResponse.json(
        { error: "CGPA must be between 0 and 10" },
        { status: 400 }
      );
    }
    if (
      !Number.isInteger(activeBacklogs) ||
      activeBacklogs < 0 ||
      activeBacklogs > 60
    ) {
      return NextResponse.json(
        { error: "Backlogs must be a whole number between 0 and 60" },
        { status: 400 }
      );
    }

    const profile = await prisma.studentProfile.create({
      data: { name, cgpa, activeBacklogs },
    });

    return NextResponse.json(profile, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not save profile" },
      { status: 500 }
    );
  }
}