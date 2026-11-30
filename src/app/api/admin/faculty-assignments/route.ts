import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDuplicateError, jsonError, parseId, parseJson, text } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const [assignments, faculty, students] = await Promise.all([
      prisma.facultyStudentAssignment.findMany({
        include: {
          faculty: { select: { id: true, name: true, department: true } },
          student: { select: { id: true, name: true, branch: true, enrollmentNo: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.facultyProfile.findMany({
        where: { approvalStatus: "APPROVED" },
        select: { id: true, name: true, department: true },
        orderBy: { name: "asc" },
      }),
      prisma.studentProfile.findMany({
        select: { id: true, name: true, branch: true, enrollmentNo: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({ assignments, faculty, students });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load faculty assignments", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const facultyId = parseId(body.facultyId);
    const studentId = parseId(body.studentId);
    const notes = text(body.notes);

    if (!facultyId) return jsonError("Valid facultyId is required", 400);
    if (!studentId) return jsonError("Valid studentId is required", 400);

    const [faculty, student] = await Promise.all([
      prisma.facultyProfile.findUnique({ where: { id: facultyId } }),
      prisma.studentProfile.findUnique({ where: { id: studentId } }),
    ]);

    if (!faculty || faculty.approvalStatus !== "APPROVED") {
      return jsonError("Approved faculty member not found", 404);
    }
    if (!student) return jsonError("Student not found", 404);

    const assignment = await prisma.facultyStudentAssignment.create({
      data: {
        facultyId,
        studentId,
        assignedById: user.id,
        notes: notes || null,
      },
      include: {
        faculty: { select: { id: true, name: true, department: true } },
        student: { select: { id: true, name: true, branch: true, enrollmentNo: true } },
      },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) {
      return jsonError("This student is already assigned to the selected faculty member", 409);
    }
    console.error(error);
    return jsonError("Could not assign student to faculty", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const { searchParams } = new URL(request.url);
    const id = parseId(searchParams.get("id"));
    if (!id) return jsonError("Valid assignment id is required", 400);

    const existing = await prisma.facultyStudentAssignment.findUnique({ where: { id } });
    if (!existing) return jsonError("Assignment not found", 404);

    await prisma.facultyStudentAssignment.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error(error);
    return jsonError("Could not remove assignment", 500);
  }
}
