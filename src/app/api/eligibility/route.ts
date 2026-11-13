import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkEligibility } from "@/lib/eligibility";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { error: "A valid studentId is required" },
        { status: 400 }
      );
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const drives = await prisma.recruitmentDrive.findMany({
      include: { company: true },
      orderBy: { createdAt: "desc" },
    });

    const results = drives.map((drive) => ({
      driveId: drive.id,
      company: drive.company.name,
      jobRole: drive.jobRole,
      ...checkEligibility(student, drive),
    }));

    return NextResponse.json({
      student: {
        id: student.id,
        name: student.name,
        cgpa: student.cgpa,
        activeBacklogs: student.activeBacklogs,
      },
      results,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not check eligibility" },
      { status: 500 }
    );
  }
}