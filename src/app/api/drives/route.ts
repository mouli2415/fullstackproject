import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseFiniteNumber, parseId, parseJson, text } from "@/lib/api";

function validateDriveFields(body: Record<string, unknown>) {
  const companyName = text(body.companyName);
  const jobRole = text(body.jobRole);
  const details = text(body.details);
  const location = text(body.location);
  const minCgpa = parseFiniteNumber(body.minCgpa);
  const maxActiveBacklogs = parseFiniteNumber(body.maxActiveBacklogs);

  if (companyName === "" || companyName.length > 100) {
    return { error: "Company name is required (max 100 characters)" } as const;
  }
  if (jobRole === "" || jobRole.length > 100) {
    return { error: "Job role is required (max 100 characters)" } as const;
  }
  if (details.length > 1000) return { error: "Details are too long" } as const;
  if (location.length > 100) return { error: "Location is too long" } as const;
  if (minCgpa === null || minCgpa < 0 || minCgpa > 10) {
    return { error: "Minimum CGPA must be between 0 and 10" } as const;
  }
  if (
    maxActiveBacklogs === null ||
    !Number.isInteger(maxActiveBacklogs) ||
    maxActiveBacklogs < 0 ||
    maxActiveBacklogs > 60
  ) {
    return { error: "Max backlogs must be a whole number between 0 and 60" } as const;
  }

  let ctcLpa: number | null = null;
  if (body.ctcLpa !== undefined && body.ctcLpa !== null && String(body.ctcLpa).trim() !== "") {
    ctcLpa = parseFiniteNumber(body.ctcLpa);
    if (ctcLpa === null || ctcLpa < 0 || ctcLpa > 500) {
      return { error: "Package (LPA) must be between 0 and 500" } as const;
    }
  }

  let lastDate: Date | null = null;
  if (body.lastDate !== undefined && body.lastDate !== null && String(body.lastDate).trim() !== "") {
    lastDate = new Date(String(body.lastDate));
    if (isNaN(lastDate.getTime())) return { error: "Last date is not valid" } as const;
  }

  return {
    companyName,
    jobRole,
    minCgpa,
    maxActiveBacklogs,
    details: details === "" ? null : details,
    ctcLpa,
    location: location === "" ? null : location,
    lastDate,
  } as const;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const drives = await prisma.recruitmentDrive.findMany({
      include: { company: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(drives);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load drives", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can add drives", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const fields = validateDriveFields(body);
    if ("error" in fields) return jsonError(fields.error ?? "Invalid drive data", 400);

    // Same company with different capital letters is treated as the same company
    const existing = await prisma.company.findFirst({
      where: { name: { equals: fields.companyName, mode: "insensitive" } },
    });

    const drive = await prisma.recruitmentDrive.create({
      data: {
        jobRole: fields.jobRole,
        minCgpa: fields.minCgpa,
        maxActiveBacklogs: fields.maxActiveBacklogs,
        details: fields.details,
        ctcLpa: fields.ctcLpa,
        location: fields.location,
        lastDate: fields.lastDate,
        company: existing
          ? { connect: { id: existing.id } }
          : { create: { name: fields.companyName } },
      },
      include: { company: true },
    });
    return NextResponse.json(drive, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not save drive", 500);
  }
}

// Placement cell opens/closes a drive or updates its details.
export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can change drives", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const driveId = parseId(body.driveId);
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const existing = await prisma.recruitmentDrive.findUnique({ where: { id: driveId } });
    if (!existing) return jsonError("Drive not found", 404);

    // Status-only update
    if (body.status !== undefined && body.jobRole === undefined) {
      const status = body.status;
      if (status !== "open" && status !== "closed") {
        return jsonError("Status must be open or closed", 400);
      }
      const updated = await prisma.recruitmentDrive.update({
        where: { id: driveId },
        data: { status },
        include: { company: true },
      });
      return NextResponse.json(updated);
    }

    const fields = validateDriveFields(body);
    if ("error" in fields) return jsonError(fields.error ?? "Invalid drive data", 400);

    let status = existing.status;
    if (body.status !== undefined) {
      if (body.status !== "open" && body.status !== "closed") {
        return jsonError("Status must be open or closed", 400);
      }
      status = body.status;
    }

    const company = await prisma.company.findFirst({
      where: { name: { equals: fields.companyName, mode: "insensitive" } },
    });

    const updated = await prisma.recruitmentDrive.update({
      where: { id: driveId },
      data: {
        jobRole: fields.jobRole,
        minCgpa: fields.minCgpa,
        maxActiveBacklogs: fields.maxActiveBacklogs,
        details: fields.details,
        ctcLpa: fields.ctcLpa,
        location: fields.location,
        lastDate: fields.lastDate,
        status,
        company: company
          ? { connect: { id: company.id } }
          : { create: { name: fields.companyName } },
      },
      include: { company: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update drive", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can delete drives", 403);

    const { searchParams } = new URL(request.url);
    const driveId = parseId(searchParams.get("driveId"));
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const existing = await prisma.recruitmentDrive.findUnique({
      where: { id: driveId },
      include: { _count: { select: { applications: true } } },
    });
    if (!existing) return jsonError("Drive not found", 404);
    if (existing._count.applications > 0) {
      return jsonError("Cannot delete a drive that has student applications. Close the drive instead.", 409);
    }

    await prisma.$transaction([
      prisma.preparationTask.deleteMany({ where: { driveId } }),
      prisma.driveRequirement.deleteMany({ where: { driveId } }),
      prisma.recruitmentDrive.delete({ where: { id: driveId } }),
    ]);

    return NextResponse.json({ deleted: true, id: driveId });
  } catch (error) {
    console.error(error);
    return jsonError("Could not delete drive", 500);
  }
}
