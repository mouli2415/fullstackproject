import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessStudent, getCurrentUser } from "@/lib/auth";
import { isDuplicateError, jsonError, parseId, parseJson, text } from "@/lib/api";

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
    const title = text(body.title);
    const description = text(body.description);
    const skillId = body.skillId ? parseId(body.skillId) : null;

    if (!studentId) return jsonError("Valid studentId is required", 400);
    if (!title || title.length > 200) {
      return jsonError("Task title is required (max 200 characters)", 400);
    }

    let dueDate: Date | null = null;
    if (body.dueDate && String(body.dueDate).trim()) {
      dueDate = new Date(String(body.dueDate));
      if (isNaN(dueDate.getTime())) return jsonError("Invalid due date", 400);
    }

    const allowed = await canAccessStudent(user, studentId);
    if (!allowed) {
      return jsonError("You are not authorized to assign tasks to this student", 403);
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { id: true, userId: true },
    });
    if (!student) return jsonError("Student not found", 404);

    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.preparationTask.create({
        data: {
          studentId,
          skillId,
          assignedByFacultyId: user.facultyProfile!.id,
          title,
          description: description || null,
          dueDate,
          isCustom: true,
          status: "pending",
        },
        include: {
          skill: true,
          assignedByFaculty: { select: { name: true, department: true } },
        },
      });

      if (student.userId) {
        await tx.notification.create({
          data: {
            userId: student.userId,
            title: `Preparation Task Assigned by ${user.facultyProfile!.name}`,
            message: title,
            type: "info",
            link: "/student/planner",
          },
        });
      }

      return created;
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) {
      return jsonError("An identical task is already assigned to this student", 409);
    }
    console.error(error);
    return jsonError("Could not assign preparation task", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "FACULTY" || !user.facultyProfile) {
      return jsonError("Faculty only", 403);
    }

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const taskId = parseId(body.taskId);
    const status = text(body.status);
    if (!taskId) return jsonError("Valid taskId is required", 400);
    if (status !== "pending" && status !== "done") {
      return jsonError("Status must be pending or done", 400);
    }

    const existing = await prisma.preparationTask.findUnique({ where: { id: taskId } });
    if (!existing) return jsonError("Task not found", 404);

    const allowed = await canAccessStudent(user, existing.studentId);
    if (!allowed) return jsonError("Not authorized", 403);

    const updated = await prisma.preparationTask.update({
      where: { id: taskId },
      data: { status, completedAt: status === "done" ? new Date() : null },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update task", 500);
  }
}
