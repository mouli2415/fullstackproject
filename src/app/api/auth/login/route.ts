import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
    const passwordOk = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    // Same message for "no such email" and "wrong password"
    if (!user || !passwordOk) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await createSession(user.id);
    return NextResponse.json({ id: user.id, email: user.email, role: user.role });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not log in" }, { status: 500 });
  }
}