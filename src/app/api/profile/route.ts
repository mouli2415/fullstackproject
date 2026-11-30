import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, text, isDuplicateError, parseFiniteNumber, parseJson } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "STUDENT") return jsonError("Students only", 403);

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: { resume: { select: { fileName: true, mimeType: true, size: true, updatedAt: true } } },
    });
    return NextResponse.json(profile);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load profile", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "STUDENT") return jsonError("Students only", 403);

    const existing = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
    if (existing) return jsonError("You already have a profile", 409);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const name = text(body.name);
    const branch = text(body.branch);
    const enrollmentNo = text(body.enrollmentNo);
    const phone = text(body.phone);
    const year = parseFiniteNumber(body.year);
    const graduationYear = parseFiniteNumber(body.graduationYear);

    if (name === "" || name.length > 100) return jsonError("Name is required (max 100 characters)", 400);
    if (branch === "" || branch.length > 60) return jsonError("Branch is required (max 60 characters)", 400);
    if (year === null || !Number.isInteger(year) || year < 1 || year > 6) return jsonError("Year must be 1-6", 400);
    if (enrollmentNo.length < 3 || enrollmentNo.length > 30) return jsonError("Enrollment number must be 3-30 characters", 400);

    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        name,
        branch,
        enrollmentNo,
        phone: phone || null,
        year,
        graduationYear: graduationYear ?? null,
        linkedinUrl: text(body.linkedinUrl) || null,
        githubUrl: text(body.githubUrl) || null,
        portfolioUrl: text(body.portfolioUrl) || null,
      },
    });
    return NextResponse.json(profile, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) return jsonError("This enrollment number is already registered", 409);
    console.error(error);
    return jsonError("Could not save profile", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "STUDENT") return jsonError("Students only", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const existing = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
    if (!existing) return jsonError("Please create your profile first", 404);

    const name = text(body.name);
    const branch = text(body.branch);
    const phone = text(body.phone);
    const year = parseFiniteNumber(body.year);
    const graduationYear = parseFiniteNumber(body.graduationYear);

    if (name === "" || name.length > 100) return jsonError("Name is required (max 100 characters)", 400);
    if (branch === "" || branch.length > 60) return jsonError("Branch is required (max 60 characters)", 400);
    if (year === null || !Number.isInteger(year) || year < 1 || year > 6) return jsonError("Year must be 1-6", 400);

    const updated = await prisma.studentProfile.update({
      where: { id: existing.id },
      data: {
        name,
        branch,
        phone: phone || null,
        year,
        graduationYear: graduationYear ?? existing.graduationYear,
        linkedinUrl: text(body.linkedinUrl) || null,
        githubUrl: text(body.githubUrl) || null,
        portfolioUrl: text(body.portfolioUrl) || null,
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update profile", 500);
  }
}
