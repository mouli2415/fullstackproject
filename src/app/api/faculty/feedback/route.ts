import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessStudent, getCurrentUser } from "@/lib/auth";
import { jsonError, parseId, parseJson, text } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "FACULTY" || !user.facultyProfile) {
      return jsonError("Faculty only", 403);
    }

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const studentId = parseId(body.studentId);
    const category = text(body.category) || "general";
    const message = text(body.message);
    const recommendation = text(body.recommendation);

    if (!studentId) return jsonError("Valid studentId is required", 400);
    if (!message || message.length > 1000) {
      return jsonError("Feedback message is required (max 1000 characters)", 400);
    }

    const allowed = await canAccessStudent(user, studentId);
    if (!allowed) {
      return jsonError("You are not authorized to provide feedback to this student", 403);
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { id: true, userId: true },
    });
    if (!student) return jsonError("Student not found", 404);

    const feedback = await prisma.$transaction(async (tx) => {
      const fb = await tx.facultyFeedback.create({
        data: {
          facultyId: user.facultyProfile!.id,
          studentId,
          category,
          message,
          recommendation: recommendation || null,
        },
        include: {
          faculty: { select: { name: true, department: true } },
        },
      });

      if (student.userId) {
        await tx.notification.create({
          data: {
            userId: student.userId,
            title: `New Faculty Feedback from ${user.facultyProfile!.name}`,
            message: recommendation
              ? `${message.slice(0, 120)} — Recommended: ${recommendation.slice(0, 100)}`
              : message.slice(0, 200),
            type: "info",
            link: "/student/planner",
          },
        });
      }

      return fb;
    });

    return NextResponse.json(feedback, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not save feedback", 500);
  }
}
