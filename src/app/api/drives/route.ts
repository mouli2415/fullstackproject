import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseFiniteNumber, parseId, parseJson, text } from "@/lib/api";

function validateDriveFields(body: Record<string, unknown>) {
  const companyId = parseId(body.companyId);
  const jobRole = text(body.jobRole);
  const minCgpa = parseFiniteNumber(body.minCgpa);
  const maxActiveBacklogs = parseFiniteNumber(body.maxActiveBacklogs);

  if (!companyId) return { error: "Valid companyId is required" } as const;
  if (jobRole === "" || jobRole.length > 100) return { error: "Job role is required (max 100 characters)" } as const;
  if (minCgpa === null || minCgpa < 0 || minCgpa > 10) return { error: "Minimum CGPA must be between 0 and 10" } as const;
  if (maxActiveBacklogs === null || !Number.isInteger(maxActiveBacklogs) || maxActiveBacklogs < 0 || maxActiveBacklogs > 60) {
    return { error: "Max backlogs must be a whole number between 0 and 60" } as const;
  }

  let ctcLpa: number | null = null;
  if (body.ctcLpa !== undefined && body.ctcLpa !== null && String(body.ctcLpa).trim() !== "") {
    ctcLpa = parseFiniteNumber(body.ctcLpa);
    if (ctcLpa === null || ctcLpa < 0 || ctcLpa > 500) return { error: "Package (LPA) must be between 0 and 500" } as const;
  }

  let lastDate: Date | null = null;
  if (body.lastDate && String(body.lastDate).trim()) {
    lastDate = new Date(String(body.lastDate));
    if (isNaN(lastDate.getTime())) return { error: "Last date is not valid" } as const;
  }

  let openDate: Date | null = null;
  if (body.openDate && String(body.openDate).trim()) {
    openDate = new Date(String(body.openDate));
    if (isNaN(openDate.getTime())) return { error: "Open date is not valid" } as const;
  }

  let driveDate: Date | null = null;
  if (body.driveDate && String(body.driveDate).trim()) {
    driveDate = new Date(String(body.driveDate));
    if (isNaN(driveDate.getTime())) return { error: "Drive date is not valid" } as const;
  }

  const vacancies = body.vacancies ? parseId(body.vacancies) : null;
  const minTenthPercent = body.minTenthPercent ? parseFiniteNumber(body.minTenthPercent) : null;
  const minTwelfthPercent = body.minTwelfthPercent ? parseFiniteNumber(body.minTwelfthPercent) : null;

  const eligibleBranches = Array.isArray(body.eligibleBranches) ? (body.eligibleBranches as string[]) : [];
  const eligibleGradYears = Array.isArray(body.eligibleGradYears) ? (body.eligibleGradYears as number[]) : [];

  const allowedStatuses = ["PENDING", "APPROVED", "REJECTED", "DRAFT", "UPCOMING", "ACTIVE", "CLOSED", "COMPLETED"];
  const status = text(body.status) || "ACTIVE";
  if (!allowedStatuses.includes(status)) return { error: "Invalid drive status" } as const;

  return {
    companyId,
    jobRole,
    jobType: text(body.jobType) || "Full-time",
    workMode: text(body.workMode) || "On-site",
    minCgpa,
    maxActiveBacklogs,
    details: text(body.details) || null,
    ctcLpa,
    location: text(body.location) || null,
    lastDate,
    openDate,
    driveDate,
    vacancies,
    minTenthPercent,
    minTwelfthPercent,
    eligibleBranches,
    eligibleGradYears,
    status,
  } as const;
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");

    const whereClause =
      user.role === "STUDENT"
        ? { status: { in: ["APPROVED", "ACTIVE"] } }
        : statusFilter
          ? { status: statusFilter }
          : {};

    const drives = await prisma.recruitmentDrive.findMany({
      where: whereClause,
      include: {
        company: true,
        requirements: { include: { skill: true } },
        createdByRecruiter: {
          select: {
            id: true,
            name: true,
            designation: true,
            phone: true,
            user: { select: { email: true } },
          },
        },
        _count: { select: { applications: true } },
      },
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

    const company = await prisma.company.findUnique({ where: { id: fields.companyId } });
    if (!company) return jsonError("Company not found", 404);

    const drive = await prisma.recruitmentDrive.create({
      data: {
        companyId: fields.companyId,
        jobRole: fields.jobRole,
        jobType: fields.jobType,
        workMode: fields.workMode,
        minCgpa: fields.minCgpa,
        maxActiveBacklogs: fields.maxActiveBacklogs,
        details: fields.details,
        ctcLpa: fields.ctcLpa,
        location: fields.location,
        lastDate: fields.lastDate,
        openDate: fields.openDate,
        driveDate: fields.driveDate,
        vacancies: fields.vacancies,
        minTenthPercent: fields.minTenthPercent,
        minTwelfthPercent: fields.minTwelfthPercent,
        eligibleBranches: fields.eligibleBranches,
        eligibleGradYears: fields.eligibleGradYears,
        status: fields.status,
      },
      include: { company: true },
    });
    return NextResponse.json(drive, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not save drive", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can change drives", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const driveId = parseId(body.driveId);
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const existing = await prisma.recruitmentDrive.findUnique({
      where: { id: driveId },
      include: {
        company: true,
        createdByRecruiter: { select: { userId: true } },
      },
    });
    if (!existing) return jsonError("Drive not found", 404);

    // Admin Approve / Reject action
    if (body.action === "APPROVE" || body.action === "REJECT") {
      const nextStatus = body.action === "APPROVE" ? "APPROVED" : "REJECTED";
      const rejectionReason = text(body.rejectionReason);
      if (rejectionReason.length > 500) {
        return jsonError("Rejection reason is too long (max 500 characters)", 400);
      }

      const updated = await prisma.$transaction(async (tx) => {
        const d = await tx.recruitmentDrive.update({
          where: { id: driveId },
          data: {
            status: nextStatus,
            rejectionReason: nextStatus === "REJECTED" ? (rejectionReason || null) : null,
          },
          include: { company: true, requirements: { include: { skill: true } } },
        });

        if (existing.createdByRecruiter?.userId) {
          await tx.notification.create({
            data: {
              userId: existing.createdByRecruiter.userId,
              title: `Placement Drive ${nextStatus === "APPROVED" ? "Approved" : "Rejected"}`,
              message:
                nextStatus === "APPROVED"
                  ? `Your drive "${existing.jobRole}" for ${existing.company.name} has been approved and is now visible to students.`
                  : `Your drive "${existing.jobRole}" for ${existing.company.name} was rejected.${rejectionReason ? ` Reason: ${rejectionReason}` : ""}`,
              type: nextStatus === "APPROVED" ? "success" : "warning",
              link: "/recruiter/drives",
            },
          });
        }
        return d;
      });
      return NextResponse.json(updated);
    }

    // Status-only update
    if (body.status !== undefined && body.jobRole === undefined) {
      const allowedStatuses = ["PENDING", "APPROVED", "REJECTED", "DRAFT", "UPCOMING", "ACTIVE", "CLOSED", "COMPLETED"];
      if (!allowedStatuses.includes(String(body.status))) return jsonError("Invalid status", 400);
      const updated = await prisma.recruitmentDrive.update({
        where: { id: driveId },
        data: { status: String(body.status) },
        include: { company: true },
      });
      return NextResponse.json(updated);
    }

    const fields = validateDriveFields(body);
    if ("error" in fields) return jsonError(fields.error ?? "Invalid drive data", 400);

    const company = await prisma.company.findUnique({ where: { id: fields.companyId } });
    if (!company) return jsonError("Company not found", 404);

    const updated = await prisma.recruitmentDrive.update({
      where: { id: driveId },
      data: {
        companyId: fields.companyId,
        jobRole: fields.jobRole,
        jobType: fields.jobType,
        workMode: fields.workMode,
        minCgpa: fields.minCgpa,
        maxActiveBacklogs: fields.maxActiveBacklogs,
        details: fields.details,
        ctcLpa: fields.ctcLpa,
        location: fields.location,
        lastDate: fields.lastDate,
        openDate: fields.openDate,
        driveDate: fields.driveDate,
        vacancies: fields.vacancies,
        minTenthPercent: fields.minTenthPercent,
        minTwelfthPercent: fields.minTwelfthPercent,
        eligibleBranches: fields.eligibleBranches,
        eligibleGradYears: fields.eligibleGradYears,
        status: fields.status,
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
    if (existing._count.applications > 0)
      return jsonError("Cannot delete a drive that has student applications. Close the drive instead.", 409);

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
