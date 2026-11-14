import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSkillGapRows } from "@/lib/skillGapData";
import { planTasks } from "@/lib/planner";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));
    const driveId = Number(searchParams.get("driveId"));

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return NextResponse.json({ error: "Valid driveId is required" }, { status: 400 });
    }

    const tasks = await prisma.preparationTask.findMany({
      where: { studentId, driveId },
      orderBy: { id: "asc" },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load tasks" }, { status: 500 });
  }
}

// Generate (or refresh) the plan from the current skill gaps
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const studentId = Number(body.studentId);
    const driveId = Number(body.driveId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "Valid studentId is required" }, { status: 400 });
    }
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return NextResponse.json({ error: "Valid driveId is required" }, { status: 400 });
    }

    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const data = await getSkillGapRows(studentId, driveId);
    if (!data) {
      return NextResponse.json({ error: "Drive not found" }, { status: 404 });
    }

    const planned = planTasks(data.rows);
    const titles = planned.map((t) => t.title);

    await prisma.$transaction([
      // Remove pending tasks that are no longer needed (done tasks stay as history)
      prisma.preparationTask.deleteMany({
        where: { studentId, driveId, status: "pending", title: { notIn: titles } },
      }),
      // Add new tasks, skip ones that already exist
      prisma.preparationTask.createMany({
        data: planned.map((t) => ({
          studentId,
          driveId,
          skillId: t.skillId,
          title: t.title,
        })),
        skipDuplicates: true,
      }),
    ]);

    const tasks = await prisma.preparationTask.findMany({
      where: { studentId, driveId },
      orderBy: { id: "asc" },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not generate tasks" }, { status: 500 });
  }
}

// Mark a task done or pending
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const taskId = Number(body.taskId);
    const status = body.status;

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return NextResponse.json({ error: "Valid taskId is required" }, { status: 400 });
    }
    if (status !== "pending" && status !== "done") {
      return NextResponse.json({ error: "Status must be pending or done" }, { status: 400 });
    }

    const existing = await prisma.preparationTask.findUnique({ where: { id: taskId } });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updated = await prisma.preparationTask.update({
      where: { id: taskId },
      data: {
        status,
        completedAt: status === "done" ? new Date() : null,
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not update task" }, { status: 500 });
  }
}