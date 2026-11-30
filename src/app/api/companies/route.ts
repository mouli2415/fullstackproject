import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseId, parseJson, text } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const companies = await prisma.company.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { drives: true } } },
    });
    return NextResponse.json(companies);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load companies", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can add companies", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const name = text(body.name);
    if (name === "" || name.length > 100) return jsonError("Company name is required (max 100 characters)", 400);

    const existing = await prisma.company.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    if (existing) return jsonError(`Company "${existing.name}" already exists`, 409);

    const company = await prisma.company.create({
      data: {
        name,
        industry: text(body.industry) || null,
        location: text(body.location) || null,
        website: text(body.website) || null,
        description: text(body.description) || null,
        hrContact: text(body.hrContact) || null,
        hrEmail: text(body.hrEmail) || null,
        logoUrl: text(body.logoUrl) || null,
        status: text(body.status) || "active",
      },
      include: { _count: { select: { drives: true } } },
    });
    return NextResponse.json(company, { status: 201 });
  } catch (error) {
    console.error(error);
    return jsonError("Could not save company", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can update companies", 403);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const id = parseId(body.id);
    const name = text(body.name);
    if (!id) return jsonError("Valid company id is required", 400);
    if (name === "" || name.length > 100) return jsonError("Company name is required (max 100 characters)", 400);

    const existing = await prisma.company.findUnique({ where: { id } });
    if (!existing) return jsonError("Company not found", 404);

    const duplicate = await prisma.company.findFirst({
      where: { id: { not: id }, name: { equals: name, mode: "insensitive" } },
    });
    if (duplicate) return jsonError(`Company "${duplicate.name}" already exists`, 409);

    const updated = await prisma.company.update({
      where: { id },
      data: {
        name,
        industry: text(body.industry) || null,
        location: text(body.location) || null,
        website: text(body.website) || null,
        description: text(body.description) || null,
        hrContact: text(body.hrContact) || null,
        hrEmail: text(body.hrEmail) || null,
        logoUrl: text(body.logoUrl) || null,
        status: text(body.status) || existing.status,
      },
      include: { _count: { select: { drives: true } } },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update company", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can delete companies", 403);

    const { searchParams } = new URL(request.url);
    const id = parseId(searchParams.get("id"));
    if (!id) return jsonError("Valid company id is required", 400);

    const existing = await prisma.company.findUnique({
      where: { id },
      include: { _count: { select: { drives: true } } },
    });
    if (!existing) return jsonError("Company not found", 404);
    if (existing._count.drives > 0)
      return jsonError("Cannot delete a company that still has recruitment drives", 409);

    await prisma.company.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error(error);
    return jsonError("Could not delete company", 500);
  }
}
