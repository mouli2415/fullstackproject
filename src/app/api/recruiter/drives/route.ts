import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseFiniteNumber, parseId, parseJson, text } from "@/lib/api";

const ALLOWED_STATUSES = ["PENDING", "APPROVED", "REJECTED", "DRAFT", "UPCOMING", "ACTIVE", "CLOSED", "COMPLETED"];

function parseRequirements(raw: unknown): { skillId: number; requiredLevel: number }[] {
  if (!Array.isArray(raw)) return [];
  const out: { skillId: number; requiredLevel: number }[] = [];
  const seen = new Set<number>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const skillId = parseId((item as Record<string, unknown>).skillId);
    const level = parseFiniteNumber((item as Record<string, unknown>).requiredLevel);
    if (skillId && level && [1, 2, 3].includes(level) && !seen.has(skillId)) {
      seen.add(skillId);
      out.push({ skillId, requiredLevel: level });
    }
  }
  return out;
}

function validateDriveInput(body: Record<string, unknown>) {
  const jobRole = text(body.jobRole);
  const minCgpa = parseFiniteNumber(body.minCgpa);
  const maxActiveBacklogs = parseFiniteNumber(body.maxActiveBacklogs);

  if (!jobRole || jobRole.length > 100) {
    return { error: "Job role is required (max 100 characters)" } as const;
  }
  if (minCgpa === null || minCgpa < 0 || minCgpa > 10) {
    return { error: "Minimum CGPA must be between 0 and 10" } as const;
  }
  if (
    maxActiveBacklogs === null ||
    !Number.isInteger(maxActiveBacklogs) ||
    maxActiveBacklogs < 0 ||
    maxActiveBacklogs > 60
  ) {
    return { error: "Max active backlogs must be a whole number between 0 and 60" } as const;
  }

  let ctcLpa: number | null = null;
  if (body.ctcLpa !== undefined && body.ctcLpa !== null && String(body.ctcLpa).trim() !== "") {
    ctcLpa = parseFiniteNumber(body.ctcLpa);
    if (ctcLpa === null || ctcLpa < 0 || ctcLpa > 500) {
      return { error: "Package (LPA) must be between 0 and 500" } as const;
    }
  }

  let lastDate: Date | null = null;
  if (body.lastDate && String(body.lastDate).trim()) {
    lastDate = new Date(String(body.lastDate));
    if (isNaN(lastDate.getTime())) return { error: "Invalid application deadline" } as const;
  }

  let openDate: Date | null = null;
  if (body.openDate && String(body.openDate).trim()) {
    openDate = new Date(String(body.openDate));
    if (isNaN(openDate.getTime())) return { error: "Invalid open date" } as const;
  }

  let driveDate: Date | null = null;
  if (body.driveDate && String(body.driveDate).trim()) {
    driveDate = new Date(String(body.driveDate));
    if (isNaN(driveDate.getTime())) return { error: "Invalid drive date" } as const;
  }

  const vacancies = body.vacancies ? parseId(body.vacancies) : null;
  const minTenthPercent = body.minTenthPercent ? parseFiniteNumber(body.minTenthPercent) : null;
  const minTwelfthPercent = body.minTwelfthPercent ? parseFiniteNumber(body.minTwelfthPercent) : null;

  const eligibleBranches = Array.isArray(body.eligibleBranches)
    ? (body.eligibleBranches as unknown[]).map((b) => String(b).trim()).filter(Boolean)
    : [];

  const eligibleGradYears = Array.isArray(body.eligibleGradYears)
    ? (body.eligibleGradYears as unknown[])
        .map((y) => Number(y))
        .filter((y) => Number.isInteger(y) && y >= 2020 && y <= 2035)
    : [];

  const status = text(body.status) || "ACTIVE";
  if (!ALLOWED_STATUSES.includes(status)) {
    return { error: "Invalid drive status" } as const;
  }

  return {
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
    requirements: parseRequirements(body.requirements),
  } as const;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const drives = await prisma.recruitmentDrive.findMany({
      where: { companyId: user.recruiterProfile.companyId },
      include: {
        company: true,
        requirements: { include: { skill: true } },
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
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const fields = validateDriveInput(body);
    if ("error" in fields) return jsonError(fields.error ?? "Invalid drive data", 400);

    const recruiter = user.recruiterProfile;

    const drive = await prisma.$transaction(async (tx) => {
      const created = await tx.recruitmentDrive.create({
        data: {
          companyId: recruiter.companyId,
          createdByRecruiterId: recruiter.id,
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
          status: "PENDING",
        },
      });

      if (fields.requirements.length > 0) {
        await tx.driveRequirement.createMany({
          data: fields.requirements.map((r) => ({
            driveId: created.id,
            skillId: r.skillId,
            requiredLevel: r.requiredLevel,
          })),
          skipDuplicates: true,
        });
      }

      return tx.recruitmentDrive.findUnique({
        where: { id: created.id },
        include: {
          company: true,
          requirements: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      });
    });

    return NextResponse.json(drive, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not create drive", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const driveId = parseId(body.driveId);
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const existing = await prisma.recruitmentDrive.findUnique({ where: { id: driveId } });
    if (!existing) return jsonError("Drive not found", 404);
    if (existing.companyId !== user.recruiterProfile.companyId) {
      return jsonError("You cannot modify another company's placement drive", 403);
    }

    // Status-only toggle (recruiters cannot self-approve PENDING or REJECTED drives)
    if (body.status !== undefined && body.jobRole === undefined) {
      const nextStatus = text(body.status);
      if (!ALLOWED_STATUSES.includes(nextStatus)) {
        return jsonError("Invalid drive status", 400);
      }
      if (["APPROVED", "ACTIVE"].includes(nextStatus) && ["PENDING", "REJECTED"].includes(existing.status)) {
        return jsonError("Only the Placement Cell can approve pending or rejected drives", 403);
      }
      const resolvedStatus =
        ["APPROVED", "ACTIVE"].includes(nextStatus) && existing.status === "DRAFT"
          ? "PENDING"
          : nextStatus;

      const updated = await prisma.recruitmentDrive.update({
        where: { id: driveId },
        data: {
          status: resolvedStatus,
          ...(resolvedStatus === "PENDING" ? { rejectionReason: null } : {}),
        },
        include: {
          company: true,
          requirements: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      });
      return NextResponse.json(updated);
    }

    const fields = validateDriveInput(body);
    if ("error" in fields) return jsonError(fields.error ?? "Invalid drive data", 400);

    const nextEditStatus =
      existing.status === "PENDING" || existing.status === "REJECTED"
        ? "PENDING"
        : existing.status;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.recruitmentDrive.update({
        where: { id: driveId },
        data: {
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
          status: nextEditStatus,
          ...(nextEditStatus === "PENDING" ? { rejectionReason: null } : {}),
        },
      });

      if (body.requirements !== undefined) {
        await tx.driveRequirement.deleteMany({ where: { driveId } });
        if (fields.requirements.length > 0) {
          await tx.driveRequirement.createMany({
            data: fields.requirements.map((r) => ({
              driveId,
              skillId: r.skillId,
              requiredLevel: r.requiredLevel,
            })),
            skipDuplicates: true,
          });
        }
      }

      return tx.recruitmentDrive.findUnique({
        where: { id: driveId },
        include: {
          company: true,
          requirements: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      });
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
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const { searchParams } = new URL(request.url);
    const driveId = parseId(searchParams.get("driveId"));
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const existing = await prisma.recruitmentDrive.findUnique({
      where: { id: driveId },
      include: { _count: { select: { applications: true } } },
    });
    if (!existing) return jsonError("Drive not found", 404);
    if (existing.companyId !== user.recruiterProfile.companyId) {
      return jsonError("You cannot delete another company's placement drive", 403);
    }
    if (existing._count.applications > 0) {
      return jsonError(
        "Cannot delete a drive that already has student applications. Unpublish or close it instead.",
        409
      );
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
