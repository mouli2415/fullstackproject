import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { computeStudentOverallReadiness } from "@/lib/studentReadiness";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "FACULTY" || !user.facultyProfile) {
      return jsonError("Faculty only", 403);
    }

    const faculty = user.facultyProfile;

    const [assignments, students, activeDrives] = await Promise.all([
      prisma.facultyStudentAssignment.findMany({
        where: { facultyId: faculty.id },
        select: { studentId: true },
      }),
      prisma.studentProfile.findMany({
        where: {
          OR: [
            { facultyAssignments: { some: { facultyId: faculty.id } } },
            { branch: { equals: faculty.department, mode: "insensitive" } },
          ],
        },
        include: {
          user: { select: { email: true, isActive: true } },
          skills: { include: { skill: true } },
          proofs: { include: { skill: true } },
          assessments: { include: { skill: true }, orderBy: { takenAt: "desc" } },
          tasks: { select: { status: true } },
          applications: { select: { status: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.recruitmentDrive.findMany({
        where: { status: { in: ["APPROVED", "ACTIVE"] } },
        include: {
          company: { select: { name: true } },
          requirements: { include: { skill: { select: { name: true } } } },
        },
      }),
    ]);

    const assignedSet = new Set(assignments.map((a) => a.studentId));
    const driveInputs = activeDrives.map((d) => ({
      id: d.id,
      jobRole: d.jobRole,
      companyName: d.company.name,
      requirements: d.requirements.map((r) => ({
        skillId: r.skillId,
        skillName: r.skill.name,
        requiredLevel: r.requiredLevel,
      })),
    }));

    return NextResponse.json(
      students.map((s) => {
        const readiness = computeStudentOverallReadiness(s, driveInputs);
        return {
          id: s.id,
          name: s.name,
          email: s.user?.email ?? null,
          enrollmentNo: s.enrollmentNo,
          branch: s.branch,
          year: s.year,
          graduationYear: s.graduationYear,
          cgpa: s.cgpa,
          activeBacklogs: s.activeBacklogs,
          academicVerified: s.academicVerified,
          isAssigned: assignedSet.has(s.id),
          readinessScore: readiness.score,
          readinessBand: readiness.band,
          averageAssessmentScore: readiness.averageAssessmentScore,
          weakSkills: readiness.weakSkills,
          missingSkills: readiness.missingSkills,
          tasksDone: s.tasks.filter((t) => t.status === "done").length,
          tasksTotal: s.tasks.length,
          applicationsCount: s.applications.length,
        };
      })
    );
  } catch (error) {
    console.error(error);
    return jsonError("Could not load students", 500);
  }
}
