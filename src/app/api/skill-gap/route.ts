import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, resolveStudentId } from "@/lib/auth";
import { jsonError, parseId } from "@/lib/api";
import { getSkillGapRows } from "@/lib/skillGapData";
import { computeReadiness } from "@/lib/readiness";
import { checkEligibility } from "@/lib/eligibility";

// Everything for ONE drive: eligibility, skill gap and readiness.
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const r = await resolveStudentId(user, searchParams.get("studentId"));
    if ("error" in r) return jsonError(r.error, r.status);

    const driveId = parseId(searchParams.get("driveId"));
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const student = await prisma.studentProfile.findUnique({
      where: { id: r.studentId },
      select: {
        id: true,
        name: true,
        cgpa: true,
        tenthPercent: true,
        twelfthPercent: true,
        activeBacklogs: true,
        academicVerified: true,
        branch: true,
        graduationYear: true,
      },
    });
    if (!student) return jsonError("Student not found", 404);

    const data = await getSkillGapRows(r.studentId, driveId);
    if (!data) return jsonError("Drive not found", 404);

    if (user.role === "STUDENT" && !["APPROVED", "ACTIVE"].includes(data.drive.status)) {
      return jsonError("This recruitment drive is not available", 403);
    }

    const application = await prisma.application.findUnique({
      where: { studentId_driveId: { studentId: r.studentId, driveId } },
      include: { history: { orderBy: { createdAt: "asc" } } },
    });

    const { drive, rows } = data;
    return NextResponse.json({
      student,
      drive: {
        id: drive.id,
        company: drive.company.name,
        companyWebsite: drive.company.website,
        companyLocation: drive.company.location,
        companyIndustry: drive.company.industry,
        jobRole: drive.jobRole,
        jobType: drive.jobType,
        workMode: drive.workMode,
        details: drive.details,
        ctcLpa: drive.ctcLpa,
        location: drive.location,
        openDate: drive.openDate,
        lastDate: drive.lastDate,
        driveDate: drive.driveDate,
        vacancies: drive.vacancies,
        status: drive.status,
        minCgpa: drive.minCgpa,
        maxActiveBacklogs: drive.maxActiveBacklogs,
        minTenthPercent: drive.minTenthPercent,
        minTwelfthPercent: drive.minTwelfthPercent,
        eligibleBranches: drive.eligibleBranches,
        eligibleGradYears: drive.eligibleGradYears,
      },
      eligibility: checkEligibility(student, drive),
      rows,
      readiness: computeReadiness(rows),
      application,
    });
  } catch (error) {
    console.error(error);
    return jsonError("Could not analyze skill gap", 500);
  }
}
