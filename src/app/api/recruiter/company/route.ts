import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl, jsonError, parseJson, text } from "@/lib/api";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const [company, recruiter] = await Promise.all([
      prisma.company.findUnique({
        where: { id: user.recruiterProfile.companyId },
        include: { _count: { select: { drives: true } } },
      }),
      prisma.recruiterProfile.findUnique({
        where: { id: user.recruiterProfile.id },
      }),
    ]);

    return NextResponse.json({ company, recruiter });
  } catch (error) {
    console.error(error);
    return jsonError("Could not load company profile", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in", 401);
    if (user.role !== "RECRUITER" || !user.recruiterProfile) {
      return jsonError("Recruiters only", 403);
    }

    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const companyId = user.recruiterProfile.companyId;
    const companyName = text(body.companyName);
    const industry = text(body.industry);
    const website = text(body.website);
    const description = text(body.description);
    const location = text(body.location);
    const hrContact = text(body.hrContact);
    const hrEmail = text(body.hrEmail);

    const recruiterName = text(body.recruiterName);
    const designation = text(body.designation);
    const phone = text(body.phone);

    if (!companyName || companyName.length > 100) {
      return jsonError("Company name is required (max 100 characters)", 400);
    }
    if (website && !isSafeUrl(website)) {
      return jsonError("Website must be a valid http:// or https:// URL", 400);
    }
    if (!recruiterName || recruiterName.length > 100) {
      return jsonError("Recruiter name is required (max 100 characters)", 400);
    }

    const duplicate = await prisma.company.findFirst({
      where: {
        id: { not: companyId },
        name: { equals: companyName, mode: "insensitive" },
      },
    });
    if (duplicate) {
      return jsonError(`Another company named "${duplicate.name}" already exists`, 409);
    }

    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.update({
        where: { id: companyId },
        data: {
          name: companyName,
          industry: industry || null,
          website: website || null,
          description: description || null,
          location: location || null,
          hrContact: hrContact || recruiterName,
          hrEmail: hrEmail || user.email,
        },
      });
      const recruiter = await tx.recruiterProfile.update({
        where: { id: user.recruiterProfile!.id },
        data: {
          name: recruiterName,
          designation: designation || null,
          phone: phone || null,
        },
      });
      return { company, recruiter };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return jsonError("Could not update company profile", 500);
  }
}
