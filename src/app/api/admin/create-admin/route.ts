import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDuplicateError, jsonError, parseJson } from "@/lib/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Admins only", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !EMAIL_PATTERN.test(email)) {
      return jsonError("Enter a valid email address", 400);
    }
    if (password.length < 8 || password.length > 72) {
      return jsonError("Password must be 8 to 72 characters", 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return jsonError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "ADMIN",
        approvalStatus: "APPROVED",
        approvedAt: new Date(),
      },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) {
      return jsonError("An account with this email already exists", 409);
    }
    console.error(error);
    return jsonError("Could not create admin account", 500);
  }
}
