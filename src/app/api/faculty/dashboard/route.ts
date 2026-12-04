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

    const [assignments, deptStudents, activeDrives] = await Promise.all([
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
          proofs: { include: { skill: true }, orderBy: { createdAt: "desc" } },
          assessments: { include: { skill: true }, orderBy: { takenAt: "desc" } },
          tasks: { select: { id: true, status: true, title: true, createdAt: true, completedAt: true } },
          applications: {
            include: { drive: { include: { company: { select: { name: true } } } } },
            orderBy: { updatedAt: "desc" },
          },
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

    const studentSummaries = deptStudents.map((s) => {
      const readiness = computeStudentOverallReadiness(s, driveInputs);
      const tasksDone = s.tasks.filter((t) => t.status === "done").length;
      return {
        id: s.id,
        name: s.name,
        email: s.user?.email ?? null,
        branch: s.branch,
        year: s.year,
        graduationYear: s.graduationYear,
        cgpa: s.cgpa,
        academicVerified: s.academicVerified,
        isAssigned: assignedSet.has(s.id),
        readinessScore: readiness.score,
        readinessBand: readiness.band,
        weakSkills: readiness.weakSkills,
        missingSkills: readiness.missingSkills,
        tasksDone,
        tasksTotal: s.tasks.length,
        applicationsCount: s.applications.length,
        selectedCount: s.applications.filter((a) => a.status === "SELECTED").length,
      };
    });

    const totalAssignedStudents = studentSummaries.filter((s) => s.isAssigned).length;
    const totalAuthorizedStudents = studentSummaries.length;
    const averageReadinessScore =
      totalAuthorizedStudents > 0
        ? Math.round(
            studentSummaries.reduce((acc, s) => acc + s.readinessScore, 0) / totalAuthorizedStudents
          )
        : 0;
    const placementReadyStudents = studentSummaries.filter((s) => s.readinessScore >= 75).length;
    const studentsNeedingImprovement = studentSummaries.filter((s) => s.readinessScore < 50).length;

    // Collect recent activities from authorized students
    const activities: {
      id: string;
      studentId: number;
      studentName: string;
      type: string;
      detail: string;
      timestamp: Date;
    }[] = [];

    for (const s of deptStudents) {
      for (const a of s.assessments.slice(0, 2)) {
        activities.push({
          id: `assess-${a.id}`,
          studentId: s.id,
          studentName: s.name,
          type: "Assessment",
          detail: `Scored ${a.score}% in ${a.skill.name}`,
          timestamp: a.takenAt,
        });
      }
      for (const p of s.proofs.slice(0, 2)) {
        activities.push({
          id: `proof-${p.id}`,
          studentId: s.id,
          studentName: s.name,
          type: p.type === "project" ? "Project" : "Certificate",
          detail: `${p.title} (${p.skill.name}) — ${p.status}`,
          timestamp: p.createdAt,
        });
      }
      for (const app of s.applications.slice(0, 2)) {
        activities.push({
          id: `app-${app.id}`,
          studentId: s.id,
          studentName: s.name,
          type: "Application",
          detail: `${app.drive.company.name} (${app.drive.jobRole}) — ${app.status}`,
          timestamp: app.updatedAt,
        });
      }
    }

    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({
      faculty,
      stats: {
        totalAssignedStudents,
        totalAuthorizedStudents,
        averageReadinessScore,
        placementReadyStudents,
        studentsNeedingImprovement,
      },
      students: studentSummaries,
      recentActivities: activities.slice(0, 12),
    });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load faculty dashboard", 500);
  }
}
