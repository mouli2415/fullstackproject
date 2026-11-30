import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseId, parseJson, text } from "@/lib/api";
import { checkEligibility } from "@/lib/eligibility";
import { analyzeSkillGap } from "@/lib/skillGap";
import { computeReadiness } from "@/lib/readiness";
import type { ApplicationStatus } from "@/generated/prisma/enums";

const ALLOWED_RECRUITER_STATUSES: ApplicationStatus[] = [
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const companyId = user.recruiterProfile.companyId;
    const { searchParams } = new URL(request.url);
    const rawDriveId = searchParams.get("driveId");
    const driveId = rawDriveId ? parseId(rawDriveId) : null;
    if (rawDriveId && !driveId) return jsonError("Valid driveId is required", 400);

    const rawStatus = searchParams.get("status");
    const statusFilter = rawStatus && rawStatus !== "ALL" ? (rawStatus as ApplicationStatus) : undefined;

    const applications = await prisma.application.findMany({
      where: {
        drive: { companyId },
        ...(driveId ? { driveId } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        student: {
          include: {
            user: { select: { email: true } },
            resume: { select: { fileName: true, size: true } },
            skills: { include: { skill: true } },
            proofs: { include: { skill: true }, orderBy: { createdAt: "desc" } },
            assessments: { include: { skill: true }, orderBy: { takenAt: "desc" } },
          },
        },
        drive: {
          include: {
            company: true,
            requirements: { include: { skill: true } },
          },
        },
        history: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { appliedAt: "desc" },
    });

    const enriched = applications.map((app) => {
      const eligibility = checkEligibility(app.student, app.drive);

      const latestScores: Record<number, number> = {};
      for (const a of app.student.assessments) {
        if (latestScores[a.skillId] === undefined) latestScores[a.skillId] = a.score;
      }
      const claimedLevels: Record<number, number> = {};
      for (const s of app.student.skills) {
        claimedLevels[s.skillId] = s.selfReportedLevel;
      }
      const verifiedLevels: Record<number, number> = {};
      const pendingSkillIds: number[] = [];
      for (const p of app.student.proofs) {
        if (p.status === "verified") {
          verifiedLevels[p.skillId] = Math.max(verifiedLevels[p.skillId] ?? 0, p.level);
        } else if (p.status === "pending") {
          pendingSkillIds.push(p.skillId);
        }
      }

      const reqs = app.drive.requirements.map((r) => ({
        skillId: r.skillId,
        skillName: r.skill.name,
        requiredLevel: r.requiredLevel,
      }));

      const gapRows = analyzeSkillGap(reqs, latestScores, claimedLevels, {
        verifiedLevels,
        pendingSkillIds,
      });
      const readiness = computeReadiness(gapRows);

      // Compute skill match % considering both proven and claimed skills against drive requirements
      let skillMatchPercent = 100;
      if (reqs.length > 0) {
        let matchedPoints = 0;
        for (const row of gapRows) {
          const level = row.provenLevel ?? row.claimedLevel ?? 0;
          matchedPoints += Math.min(level / row.requiredLevel, 1);
        }
        skillMatchPercent = Math.round((matchedPoints / reqs.length) * 100);
      }

      return {
        ...app,
        eligibility,
        readiness,
        skillMatchPercent,
        skillGapRows: gapRows,
      };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load applications", 500);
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

    const applicationId = parseId(body.applicationId);
    if (!applicationId) return jsonError("Valid applicationId is required", 400);

    const status = text(body.status) as ApplicationStatus;
    if (!ALLOWED_RECRUITER_STATUSES.includes(status)) {
      return jsonError("Invalid application status", 400);
    }

    const note = text(body.note);
    if (note.length > 500) return jsonError("Note is too long (max 500 characters)", 400);

    const existing = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        drive: { include: { company: true } },
        student: { select: { userId: true } },
      },
    });
    if (!existing) return jsonError("Application not found", 404);
    if (existing.drive.companyId !== user.recruiterProfile.companyId) {
      return jsonError("You cannot modify applications for another company's drive", 403);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const app = await tx.application.update({
        where: { id: applicationId },
        data: {
          status,
          adminNote: note || existing.adminNote,
        },
        include: {
          history: { orderBy: { createdAt: "asc" } },
        },
      });

      await tx.applicationHistory.create({
        data: {
          applicationId,
          status,
          note: note || `Updated by recruiter (${user.recruiterProfile!.name})`,
          changedById: user.id,
        },
      });

      if (existing.student.userId) {
        await tx.notification.create({
          data: {
            userId: existing.student.userId,
            title: `Application Update: ${existing.drive.company.name}`,
            message: `Your application for ${existing.drive.jobRole} is now ${status.replace("_", " ")}.`,
            type: status === "SELECTED" ? "success" : status === "REJECTED" ? "warning" : "info",
            link: "/student/applications",
          },
        });
      }

      return app;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update application status", 500);
  }
}
