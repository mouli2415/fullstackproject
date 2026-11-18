import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function academicError(cgpa: number, activeBacklogs: number): string | null {
  if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
    return "CGPA must be between 0 and 10";
  }
  if (
    !Number.isInteger(activeBacklogs) ||
    activeBacklogs < 0 ||
    activeBacklogs > 60
  ) {
    return "Backlogs must be a whole number between 0 and 60";
  }
  return null;
}

// Student sees only their own profile. Admin sees all.
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    const profiles = await prisma.studentProfile.findMany({
      where: user.role === "ADMIN" ? {} : { userId: user.id },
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

// A student creates their own profile ONCE.
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }
    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Only students can create a profile" },
        { status: 403 }
      );
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
    });
    if (existing) {
      return NextResponse.json(
        {
          error:
            "You already have a profile. Ask the placement cell to update official academic details.",
        },
        { status: 409 }
      );
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const cgpa = Number(body.cgpa);
    const activeBacklogs = Number(body.activeBacklogs);

    if (name === "" || name.length > 100) {
      return NextResponse.json(
        { error: "Name is required (max 100 characters)" },
        { status: 400 }
      );
    }
    const problem = academicError(cgpa, activeBacklogs);
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 });
    }

    const profile = await prisma.studentProfile.create({
      data: { name, cgpa, activeBacklogs, userId: user.id },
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

// Only the placement cell can change official academic records.
export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the placement cell can update academic records" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const studentId = Number(body.studentId);
    const cgpa = Number(body.cgpa);
    const activeBacklogs = Number(body.activeBacklogs);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { error: "Valid studentId is required" },
        { status: 400 }
      );
    }
    const problem = academicError(cgpa, activeBacklogs);
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 });
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { id: studentId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updated = await prisma.studentProfile.update({
      where: { id: studentId },
      data: { cgpa, activeBacklogs },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not update profile" },
      { status: 500 }
    );
  }
}