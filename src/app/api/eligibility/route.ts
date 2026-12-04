import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { checkEligibility } from "@/lib/eligibility";
import { resolveStudentId } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const r = await resolveStudentId(user, searchParams.get("studentId"));
    if ("error" in r) return jsonError(r.error, r.status);

    const student = await prisma.studentProfile.findUnique({
      where: { id: r.studentId },
      select: {
        id: true, name: true, cgpa: true, tenthPercent: true, twelfthPercent: true,
        activeBacklogs: true, academicVerified: true, branch: true, graduationYear: true,
      },
    });
    if (!student) return jsonError("Student not found", 404);

    const drives = await prisma.recruitmentDrive.findMany({
      where: user.role === "STUDENT" ? { status: { in: ["APPROVED", "ACTIVE"] } } : {},
      include: { company: true },
      orderBy: { createdAt: "desc" },
    });

    // Get student's applications
    const applications = await prisma.application.findMany({
      where: { studentId: r.studentId },
      select: { driveId: true, status: true },
    });
    const appliedMap = new Map(applications.map((a) => [a.driveId, a.status]));

    const results = drives.map((d) => ({
      driveId: d.id,
      company: d.company.name,
      companyId: d.companyId,
      jobRole: d.jobRole,
      jobType: d.jobType,
      workMode: d.workMode,
      ctcLpa: d.ctcLpa,
      location: d.location,
      lastDate: d.lastDate,
      openDate: d.openDate,
      driveDate: d.driveDate,
      vacancies: d.vacancies,
      status: d.status,
      minCgpa: d.minCgpa,
      maxActiveBacklogs: d.maxActiveBacklogs,
      minTenthPercent: d.minTenthPercent,
      minTwelfthPercent: d.minTwelfthPercent,
      eligibleBranches: d.eligibleBranches,
      eligibleGradYears: d.eligibleGradYears,
      eligibility: checkEligibility(student, d),
      applicationStatus: appliedMap.get(d.id) ?? null,
    }));

    return NextResponse.json({ student, results });
  } catch (error) {
    console.error(error);
    return jsonError("Could not check eligibility", 500);
  }
}
