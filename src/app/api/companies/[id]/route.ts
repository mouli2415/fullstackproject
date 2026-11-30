import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, parseId, parseJson, text } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);

    const { id: idStr } = await params;
    const id = parseId(idStr);
    if (!id) return jsonError("Invalid company id", 400);

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        drives: {
          select: { id: true, jobRole: true, status: true, ctcLpa: true },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { drives: true } },
      },
    });
    if (!company) return jsonError("Company not found", 404);
    return NextResponse.json(company);
  } catch (error) {
    console.error(error);
    return jsonError("Could not load company", 500);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can update companies", 403);

    const { id: idStr } = await params;
    const id = parseId(idStr);
    if (!id) return jsonError("Invalid company id", 400);

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const name = text(body.name);
    if (name === "" || name.length > 120) return jsonError("Company name is required (max 120 characters)", 400);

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

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "ADMIN") return jsonError("Only the placement cell can delete companies", 403);

    const { id: idStr } = await params;
    const id = parseId(idStr);
    if (!id) return jsonError("Invalid company id", 400);

    const existing = await prisma.company.findUnique({
      where: { id },
      include: { _count: { select: { drives: true } } },
    });
    if (!existing) return jsonError("Company not found", 404);
    if (existing._count.drives > 0)
      return jsonError("Cannot delete a company that still has recruitment drives. Remove all drives first.", 409);

    await prisma.company.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error(error);
    return jsonError("Could not delete company", 500);
  }
}
