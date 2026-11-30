import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "STUDENT") return jsonError("Students only", 403);

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json([]);

    const feedbacks = await prisma.facultyFeedback.findMany({
      where: { studentId: profile.id },
      include: { faculty: { select: { name: true, department: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(feedbacks);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load faculty feedback", 500);
  }
}
