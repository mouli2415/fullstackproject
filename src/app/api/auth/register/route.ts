import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { isDuplicateError, isSafeUrl, jsonError, parseFiniteNumber, parseJson, text } from "@/lib/api";
import { checkRateLimit, clearRateLimit } from "@/lib/rateLimit";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await parseJson(request);
    if (!body) return jsonError("Invalid request body", 400);

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rawRole = typeof body.role === "string" ? body.role.trim().toUpperCase() : "STUDENT";

    if (rawRole === "ADMIN") {
      return jsonError("Admin accounts cannot be publicly self-registered", 403);
    }
    if (!["STUDENT", "RECRUITER", "FACULTY"].includes(rawRole)) {
      return jsonError("Invalid registration role", 400);
    }

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return jsonError("Enter a valid email address", 400);
    }
    if (password.length < 8 || password.length > 72) {
      return jsonError("Password must be 8 to 72 characters", 400);
    }

    const limit = checkRateLimit(`register:${email}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) {
      return jsonError(
        `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
        429
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return jsonError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    if (rawRole === "STUDENT") {
      const name = text(body.name);
      const branch = text(body.branch);
      const enrollmentNo = text(body.enrollmentNo);
      const phone = text(body.phone);
      const year = parseFiniteNumber(body.year);
      const graduationYear = parseFiniteNumber(body.graduationYear);

      if (enrollmentNo) {
        const dupEnroll = await prisma.studentProfile.findUnique({ where: { enrollmentNo } });
        if (dupEnroll) {
          return jsonError("This enrollment number is already registered", 409);
        }
      }

      const user = await prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email,
            passwordHash,
            role: "STUDENT",
            approvalStatus: "APPROVED",
            approvedAt: new Date(),
          },
        });
        if (name) {
          await tx.studentProfile.create({
            data: {
              userId: createdUser.id,
              name,
              branch: branch || null,
              year: year && Number.isInteger(year) ? year : null,
              graduationYear: graduationYear && Number.isInteger(graduationYear) ? graduationYear : null,
              enrollmentNo: enrollmentNo || null,
              phone: phone || null,
            },
          });
        }
        return createdUser;
      });

      clearRateLimit(`register:${email}`);
      await createSession(user.id);
      return NextResponse.json(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          requiresApproval: false,
          redirectTo: "/student",
          message: "Student account created successfully.",
        },
        { status: 201 }
      );
    }

    if (rawRole === "RECRUITER") {
      const name = text(body.name);
      const companyName = text(body.companyName);
      const industry = text(body.industry);
      const website = text(body.website);
      const description = text(body.description);
      const location = text(body.location);
      const designation = text(body.designation);
      const phone = text(body.phone);

      if (!name || name.length > 100) {
        return jsonError("Full name is required (max 100 characters)", 400);
      }
      if (!companyName || companyName.length > 100) {
        return jsonError("Company name is required (max 100 characters)", 400);
      }
      if (website && !isSafeUrl(website)) {
        return jsonError("Company website must be a valid http:// or https:// URL", 400);
      }

      const user = await prisma.$transaction(async (tx) => {
        let company = await tx.company.findFirst({
          where: { name: { equals: companyName, mode: "insensitive" } },
        });
        if (!company) {
          company = await tx.company.create({
            data: {
              name: companyName,
              industry: industry || null,
              website: website || null,
              description: description || null,
              location: location || null,
              hrContact: name,
              hrEmail: email,
              status: "active",
            },
          });
        }

        const createdUser = await tx.user.create({
          data: {
            email,
            passwordHash,
            role: "RECRUITER",
            approvalStatus: "PENDING",
          },
        });

        await tx.recruiterProfile.create({
          data: {
            userId: createdUser.id,
            companyId: company.id,
            name,
            designation: designation || null,
            phone: phone || null,
            approvalStatus: "PENDING",
          },
        });

        return createdUser;
      });

      clearRateLimit(`register:${email}`);
      return NextResponse.json(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          requiresApproval: true,
          message:
            "Recruiter registration submitted! Your account is pending Admin approval before you can log in.",
        },
        { status: 201 }
      );
    }

    // FACULTY
    const name = text(body.name);
    const department = text(body.department);
    const designation = text(body.designation);
    const employeeId = text(body.employeeId);
    const phone = text(body.phone);

    if (!name || name.length > 100) {
      return jsonError("Full name is required (max 100 characters)", 400);
    }
    if (!department || department.length > 60) {
      return jsonError("Department is required (max 60 characters)", 400);
    }
    if (employeeId) {
      const dupEmp = await prisma.facultyProfile.findUnique({ where: { employeeId } });
      if (dupEmp) {
        return jsonError("This employee ID is already registered", 409);
      }
    }

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: "FACULTY",
          approvalStatus: "PENDING",
        },
      });
      await tx.facultyProfile.create({
        data: {
          userId: createdUser.id,
          name,
          department,
          designation: designation || null,
          employeeId: employeeId || null,
          phone: phone || null,
          approvalStatus: "PENDING",
        },
      });
      return createdUser;
    });

    clearRateLimit(`register:${email}`);
    return NextResponse.json(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        requiresApproval: true,
        message:
          "Faculty registration submitted! Your account is pending Admin approval before you can log in.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (isDuplicateError(error)) {
      return jsonError("An account with this email or identifier already exists", 409);
    }
    console.error(error);
    return jsonError("Could not register", 500);
  }
}
