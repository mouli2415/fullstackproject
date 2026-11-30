import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseId, parseJson, text } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const [recruiters, faculty, admins] = await Promise.all([
      prisma.recruiterProfile.findMany({
        include: {
          user: { select: { id: true, email: true, isActive: true, approvalStatus: true, createdAt: true } },
          company: { select: { id: true, name: true, industry: true, website: true } },
        },
        orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
      }),
      prisma.facultyProfile.findMany({
        include: {
          user: { select: { id: true, email: true, isActive: true, approvalStatus: true, createdAt: true } },
          _count: { select: { assignments: true } },
        },
        orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
      }),
      prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true, email: true, isActive: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    return NextResponse.json({ recruiters, faculty, admins });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load user accounts", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const targetUserId = parseId(body.userId);
    if (!targetUserId) return jsonError("Valid userId is required", 400);

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: { recruiterProfile: true, facultyProfile: true },
    });
    if (!target) return jsonError("User not found", 404);

    if (body.action === "APPROVE" || body.action === "REJECT") {
      const nextStatus = body.action === "APPROVE" ? "APPROVED" : "REJECTED";
      const reason = text(body.reason);
      if (nextStatus === "REJECTED" && reason.length > 300) {
        return jsonError("Rejection reason too long (max 300 characters)", 400);
      }

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: targetUserId },
          data: {
            approvalStatus: nextStatus,
            approvedAt: nextStatus === "APPROVED" ? new Date() : null,
            approvalNote: reason || null,
          },
        });
        if (target.recruiterProfile) {
          await tx.recruiterProfile.update({
            where: { userId: targetUserId },
            data: {
              approvalStatus: nextStatus,
              rejectionReason: nextStatus === "REJECTED" ? (reason || "Rejected by Admin") : null,
            },
          });
        }
        if (target.facultyProfile) {
          await tx.facultyProfile.update({
            where: { userId: targetUserId },
            data: {
              approvalStatus: nextStatus,
              rejectionReason: nextStatus === "REJECTED" ? (reason || "Rejected by Admin") : null,
            },
          });
        }
      });

      return NextResponse.json({ updated: true, approvalStatus: nextStatus });
    }

    if (body.isActive !== undefined) {
      if (targetUserId === user.id && !body.isActive) {
        return jsonError("You cannot deactivate your own admin account", 400);
      }
      await prisma.user.update({
        where: { id: targetUserId },
        data: { isActive: Boolean(body.isActive) },
      });
      return NextResponse.json({ updated: true, isActive: Boolean(body.isActive) });
    }

    return jsonError("Nothing to update", 400);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update user account", 500);
  }
}
