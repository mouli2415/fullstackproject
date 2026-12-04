import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessStudent, getCurrentUser } from "@/lib/auth";
import { jsonError, parseId } from "@/lib/api";
import { computeStudentOverallReadiness } from "@/lib/studentReadiness";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "FACULTY" || !user.facultyProfile) {
      return jsonError("Faculty only", 403);
    }

    const { id } = await context.params;
    const studentId = parseId(id);
    if (!studentId) return jsonError("Valid student id is required", 400);

    const allowed = await canAccessStudent(user, studentId);
    if (!allowed) {
      return jsonError("You are not authorized to view this student", 403);
    }

    const [student, activeDrives, skillsList] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { id: studentId },
        include: {
          user: { select: { email: true, isActive: true } },
          skills: { include: { skill: true } },
          proofs: { include: { skill: true }, orderBy: { createdAt: "desc" } },
          assessments: { include: { skill: true }, orderBy: { takenAt: "desc" } },
          tasks: {
            include: {
              skill: true,
              drive: { include: { company: { select: { name: true } } } },
              assignedByFaculty: { select: { name: true, department: true } },
            },
            orderBy: [{ status: "asc" }, { createdAt: "desc" }],
          },
          applications: {
            include: { drive: { include: { company: true } } },
            orderBy: { appliedAt: "desc" },
          },
          facultyFeedbacks: {
            include: { faculty: { select: { name: true, department: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      prisma.recruitmentDrive.findMany({
        where: { status: { in: ["APPROVED", "ACTIVE"] } },
        include: {
          company: { select: { name: true } },
          requirements: { include: { skill: { select: { name: true } } } },
        },
      }),
      prisma.skill.findMany({ orderBy: { name: "asc" } }),
    ]);

    if (!student) return jsonError("Student not found", 404);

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

    const readiness = computeStudentOverallReadiness(student, driveInputs);

    return NextResponse.json({
      student,
      readiness,
      skillsList,
    });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load student details", 500);
  }
}
