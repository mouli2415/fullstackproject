import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const drives = await prisma.recruitmentDrive.findMany({
      include: { company: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(drives);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not load drives" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const companyName =
      typeof body.companyName === "string" ? body.companyName.trim() : "";
    const jobRole = typeof body.jobRole === "string" ? body.jobRole.trim() : "";
    const details =
      typeof body.details === "string" && body.details.trim() !== ""
        ? body.details.trim()
        : null;
    const minCgpa = Number(body.minCgpa);
    const maxActiveBacklogs = Number(body.maxActiveBacklogs);

    if (companyName === "") {
      return NextResponse.json(
        { error: "Company name is required" },
        { status: 400 }
      );
    }
    if (jobRole === "") {
      return NextResponse.json(
        { error: "Job role is required" },
        { status: 400 }
      );
    }
    if (isNaN(minCgpa) || minCgpa < 0 || minCgpa > 10) {
      return NextResponse.json(
        { error: "Minimum CGPA must be between 0 and 10" },
        { status: 400 }
      );
    }
    if (
      !Number.isInteger(maxActiveBacklogs) ||
      maxActiveBacklogs < 0 ||
      maxActiveBacklogs > 60
    ) {
      return NextResponse.json(
        { error: "Max backlogs must be a whole number between 0 and 60" },
        { status: 400 }
      );
    }

    const drive = await prisma.recruitmentDrive.create({
      data: {
        jobRole,
        minCgpa,
        maxActiveBacklogs,
        details,
        company: {
          connectOrCreate: {
            where: { name: companyName },
            create: { name: companyName },
          },
        },
      },
      include: { company: true },
    });

    return NextResponse.json(drive, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not save drive" },
      { status: 500 }
    );
  }
}