import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { jsonError, parseJson } from "@/lib/api";
import { checkRateLimit, clearRateLimit } from "@/lib/rateLimit";
import { getDashboardPath } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return jsonError("Email and password are required", 400);
    }

    const key = `login:${email}`;
    const limit = checkRateLimit(key, 12, 10 * 60 * 1000);
    if (!limit.allowed) {
      return jsonError(
        `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
        429
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        recruiterProfile: { select: { approvalStatus: true, rejectionReason: true } },
        facultyProfile: { select: { approvalStatus: true, rejectionReason: true } },
      },
    });
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) return jsonError("Invalid email or password", 401);

    if (!user.isActive) {
      return jsonError("Your account has been deactivated. Please contact the placement cell.", 403);
    }

    const effectiveApproval =
      user.role === "RECRUITER"
        ? (user.recruiterProfile?.approvalStatus ?? user.approvalStatus)
        : user.role === "FACULTY"
          ? (user.facultyProfile?.approvalStatus ?? user.approvalStatus)
          : user.approvalStatus;

    if (effectiveApproval === "PENDING") {
      return jsonError(
        "Your account is pending Admin approval. You will be able to log in once approved.",
        403
      );
    }

    if (effectiveApproval === "REJECTED") {
      const reason =
        user.recruiterProfile?.rejectionReason ||
        user.facultyProfile?.rejectionReason ||
        user.approvalNote;
      return jsonError(
        reason
          ? `Your account registration was rejected: ${reason}`
          : "Your account registration was rejected by the Admin.",
        403
      );
    }

    clearRateLimit(key);
    await createSession(user.id);
    return NextResponse.json({
      id: user.id,
      email: user.email,
      role: user.role,
      redirectTo: getDashboardPath(user.role),
    });
  } catch (error) {
    console.error(error);
    return jsonError("Could not log in", 500);
  }
}
