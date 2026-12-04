import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const companyId = user.recruiterProfile.companyId;

    const [company, drives, applications, recentApps] = await Promise.all([
      prisma.company.findUnique({ where: { id: companyId } }),
      prisma.recruitmentDrive.findMany({
        where: { companyId },
        include: {
          _count: { select: { applications: true, requirements: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.application.findMany({
        where: { drive: { companyId } },
        select: { status: true },
      }),
      prisma.application.findMany({
        where: { drive: { companyId } },
        include: {
          student: { select: { id: true, name: true, branch: true, cgpa: true } },
          drive: { select: { id: true, jobRole: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
    ]);

    const totalDrives = drives.length;
    const activeDrives = drives.filter((d) => d.status === "APPROVED" || d.status === "ACTIVE").length;
    const pendingDrives = drives.filter((d) => d.status === "PENDING").length;
    const totalApplications = applications.length;
    const pendingApplications = applications.filter((a) =>
      a.status === "APPLIED" || a.status === "UNDER_REVIEW"
    ).length;
    const shortlistedCandidates = applications.filter((a) =>
      a.status === "SHORTLISTED" || a.status === "INTERVIEW"
    ).length;
    const selectedCandidates = applications.filter((a) => a.status === "SELECTED").length;
    const rejectedCandidates = applications.filter((a) => a.status === "REJECTED").length;

    return NextResponse.json({
      company,
      recruiter: user.recruiterProfile,
      stats: {
        totalDrives,
        activeDrives,
        pendingDrives,
        totalApplications,
        pendingApplications,
        shortlistedCandidates,
        selectedCandidates,
        rejectedCandidates,
      },
      drives,
      recentActivities: recentApps.map((a) => ({
        applicationId: a.id,
        studentId: a.student.id,
        studentName: a.student.name,
        branch: a.student.branch,
        cgpa: a.student.cgpa,
        jobRole: a.drive.jobRole,
        status: a.status,
        appliedAt: a.appliedAt,
        updatedAt: a.updatedAt,
      })),
    });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load recruiter dashboard", 500);
  }
}
