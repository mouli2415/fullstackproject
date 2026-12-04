import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, resolveStudentId } from "@/lib/auth";
import { isDuplicateError, jsonError, parseId, parseJson, text } from "@/lib/api";
import { checkEligibility } from "@/lib/eligibility";
import type { ApplicationStatus } from "@/generated/prisma/enums";

const VALID_STATUSES: ApplicationStatus[] = [
  "APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED", "WITHDRAWN",
];

function isPastDeadline(lastDate: Date | null): boolean {
  if (!lastDate) return false;
  const deadline = new Date(lastDate);
  if (deadline.getUTCHours() === 0 && deadline.getUTCMinutes() === 0 && deadline.getUTCSeconds() === 0) {
    deadline.setUTCHours(23, 59, 59, 999);
  }
  return Date.now() > deadline.getTime();
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const rawDriveId = searchParams.get("driveId");
    const driveId = rawDriveId ? parseId(rawDriveId) : null;
    if (rawDriveId && !driveId) return jsonError("Valid driveId is required", 400);

    const rawStatus = searchParams.get("status");
    let statusFilter: ApplicationStatus | undefined;
    if (rawStatus && VALID_STATUSES.includes(rawStatus as ApplicationStatus)) {
      statusFilter = rawStatus as ApplicationStatus;
    }

    if (user.role === "ADMIN") {
      const applications = await prisma.application.findMany({
        where: {
          ...(driveId ? { driveId } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        include: {
          student: {
            select: {
              id: true, name: true, enrollmentNo: true, branch: true, year: true,
              graduationYear: true, cgpa: true, tenthPercent: true, twelfthPercent: true,
              activeBacklogs: true, academicVerified: true, phone: true,
              user: { select: { email: true } },
              resume: { select: { fileName: true, size: true } },
            },
          },
          drive: { include: { company: true } },
          history: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { appliedAt: "desc" },
      });
      return NextResponse.json(applications);
    }

    const r = await resolveStudentId(user, searchParams.get("studentId"));
    if ("error" in r) return jsonError(r.error, r.status);

    const applications = await prisma.application.findMany({
      where: {
        studentId: r.studentId,
        ...(driveId ? { driveId } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        drive: { include: { company: true } },
        history: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { appliedAt: "desc" },
    });
    return NextResponse.json(applications);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load applications", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "STUDENT") return jsonError("Only students can submit applications", 403);

    const r = await resolveStudentId(user, null);
    if ("error" in r) return jsonError(r.error, r.status);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const driveId = parseId(body.driveId);
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const [student, drive] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { id: r.studentId },
        select: {
          id: true, cgpa: true, tenthPercent: true, twelfthPercent: true,
          activeBacklogs: true, academicVerified: true, branch: true, graduationYear: true,
        },
      }),
      prisma.recruitmentDrive.findUnique({ where: { id: driveId }, include: { company: true } }),
    ]);

    if (!student) return jsonError("Please create your profile first", 404);
    if (!drive) return jsonError("Drive not found", 404);
    if (!["APPROVED", "ACTIVE"].includes(drive.status)) {
      return jsonError("This recruitment drive is not approved or accepting applications", 409);
    }
    if (isPastDeadline(drive.lastDate)) return jsonError("The application deadline for this drive has passed", 409);

    const eligibility = checkEligibility(student, drive);
    if (!eligibility.eligible) {
      return jsonError(eligibility.reasons[0] ?? "You are not eligible for this drive", 403);
    }

    const existing = await prisma.application.findUnique({
      where: { studentId_driveId: { studentId: student.id, driveId } },
    });
    if (existing) return jsonError("You have already applied to this drive", 409);

    const created = await prisma.application.create({
      data: {
        studentId: student.id,
        driveId,
        status: "APPLIED",
        history: { create: { status: "APPLIED", note: "Application submitted by student", changedById: user.id } },
      },
      include: { drive: { include: { company: true } }, history: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) return jsonError("You have already applied to this drive", 409);
    console.error(error);
    return jsonError("Could not submit application", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const applicationId = parseId(body.applicationId);
    if (!applicationId) return jsonError("Valid applicationId is required", 400);

    const existing = await prisma.application.findUnique({ where: { id: applicationId } });
    if (!existing) return jsonError("Application not found", 404);

    // Students can only withdraw their own application
    if (user.role === "STUDENT") {
      const r = await resolveStudentId(user, null);
      if ("error" in r) return jsonError(r.error, r.status);
      if (existing.studentId !== r.studentId) return jsonError("Not allowed", 403);
      if (body.status !== "WITHDRAWN") return jsonError("Students can only withdraw applications", 403);
      if (!["APPLIED", "UNDER_REVIEW"].includes(existing.status)) {
        return jsonError("You can only withdraw applications that are Applied or Under Review", 409);
      }
    } else if (user.role !== "ADMIN") {
      return jsonError("Not authorized", 403);
    }

    const status = body.status as string;
    if (!VALID_STATUSES.includes(status as ApplicationStatus)) {
      return jsonError("Invalid application status", 400);
    }
    const note = text(body.note);
    if (note.length > 500) return jsonError("Note is too long (max 500 characters)", 400);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.application.update({
        where: { id: applicationId },
        data: {
          status: status as ApplicationStatus,
          adminNote: note || existing.adminNote,
        },
      });
      await tx.applicationHistory.create({
        data: {
          applicationId,
          status: status as ApplicationStatus,
          note: note || null,
          changedById: user.id,
        },
      });
      return tx.application.findUnique({
        where: { id: applicationId },
        include: {
          student: {
            select: {
              id: true, name: true, enrollmentNo: true, branch: true, year: true,
              cgpa: true, activeBacklogs: true, academicVerified: true, phone: true,
              user: { select: { email: true } },
              resume: { select: { fileName: true, size: true } },
            },
          },
          drive: { include: { company: true } },
          history: { orderBy: { createdAt: "asc" } },
        },
      });
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update application", 500);
  }
}
