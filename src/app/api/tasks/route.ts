import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, resolveStudentId } from "@/lib/auth";
import { jsonError, parseId } from "@/lib/api";
import { getSkillGapRows } from "@/lib/skillGapData";
import { planTasks } from "@/lib/planner";
import { parseJson, text } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const r = await resolveStudentId(user, searchParams.get("studentId"));
    if ("error" in r) return jsonError(r.error, r.status);

    const rawDriveId = searchParams.get("driveId");
    const driveId = rawDriveId ? parseId(rawDriveId) : null;

    const tasks = await prisma.preparationTask.findMany({
      where: { studentId: r.studentId, ...(driveId ? { driveId } : {}) },
      include: {
        drive: { include: { company: true } },
        skill: true,
        assignedByFaculty: { select: { name: true, department: true } },
      },
      orderBy: [{ status: "asc" }, { id: "asc" }],
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load tasks", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const r = await resolveStudentId(user, body.studentId);
    if ("error" in r) return jsonError(r.error, r.status);

    // Manual task creation
    if (body.isCustom === true) {
      const title = text(body.title);
      if (!title) return jsonError("Task title is required", 400);
      const task = await prisma.preparationTask.create({
        data: {
          studentId: r.studentId,
          driveId: body.driveId ? parseId(body.driveId) : null,
          title,
          description: text(body.description) || null,
          dueDate: body.dueDate ? new Date(String(body.dueDate)) : null,
          isCustom: true,
        },
        include: { drive: { include: { company: true } } },
      });
      return NextResponse.json(task, { status: 201 });
    }

    // Auto-generate from skill gap
    const driveId = parseId(body.driveId);
    if (!driveId) return jsonError("Valid driveId is required", 400);

    const data = await getSkillGapRows(r.studentId, driveId);
    if (!data) return jsonError("Drive not found", 404);

    const studentId = r.studentId;
    const planned = planTasks(data.rows);
    const titles = planned.map((t) => t.title);

    await prisma.$transaction([
      prisma.preparationTask.deleteMany({
        where: { studentId, driveId, status: "pending", isCustom: false, title: { notIn: titles } },
      }),
      prisma.preparationTask.createMany({
        data: planned.map((t) => ({ studentId, driveId, skillId: t.skillId, title: t.title })),
        skipDuplicates: true,
      }),
    ]);

    const tasks = await prisma.preparationTask.findMany({
      where: { studentId, driveId },
      include: { drive: { include: { company: true } } },
      orderBy: { id: "asc" },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return jsonError("Could not create tasks", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);
    const taskId = parseId(body.taskId);
    const status = body.status;

    if (!taskId) return jsonError("Valid taskId is required", 400);
    if (status !== "pending" && status !== "done") return jsonError("Status must be pending or done", 400);

    const existing = await prisma.preparationTask.findUnique({ where: { id: taskId } });
    if (!existing) return jsonError("Task not found", 404);

    const r = await resolveStudentId(user, existing.studentId);
    if ("error" in r) return jsonError("Not allowed", 403);
    if (r.studentId !== existing.studentId && user.role !== "ADMIN") return jsonError("Not allowed", 403);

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

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { searchParams } = new URL(request.url);
    const taskId = parseId(searchParams.get("taskId"));
    if (!taskId) return jsonError("Valid taskId is required", 400);

    const existing = await prisma.preparationTask.findUnique({ where: { id: taskId } });
    if (!existing) return jsonError("Task not found", 404);

    const r = await resolveStudentId(user, existing.studentId);
    if ("error" in r || r.studentId !== existing.studentId && user.role !== "ADMIN") {
      return jsonError("Not allowed", 403);
    }

    await prisma.preparationTask.delete({ where: { id: taskId } });
    return NextResponse.json({ deleted: true, id: taskId });
  } catch (error) {
    console.error(error);
    return jsonError("Could not delete task", 500);
  }
}
