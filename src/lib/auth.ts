import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { parseId } from "@/lib/api";

export type UserRole = "STUDENT" | "ADMIN" | "RECRUITER" | "FACULTY";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export type CurrentUser = {
  id: number;
  email: string;
  role: UserRole;
  isActive: boolean;
  approvalStatus: ApprovalStatus;
  recruiterProfile: {
    id: number;
    companyId: number;
    name: string;
    approvalStatus: ApprovalStatus;
  } | null;
  facultyProfile: {
    id: number;
    department: string;
    name: string;
    approvalStatus: ApprovalStatus;
  } | null;
};

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "RECRUITER":
      return "/recruiter";
    case "FACULTY":
      return "/faculty";
    default:
      return "/student";
  }
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      approvalStatus: true,
      recruiterProfile: {
        select: { id: true, companyId: true, name: true, approvalStatus: true },
      },
      facultyProfile: {
        select: { id: true, department: true, name: true, approvalStatus: true },
      },
    },
  });

  if (!user || !user.isActive || user.approvalStatus !== "APPROVED") {
    return null;
  }
  if (user.role === "RECRUITER" && (!user.recruiterProfile || user.recruiterProfile.approvalStatus !== "APPROVED")) {
    return null;
  }
  if (user.role === "FACULTY" && (!user.facultyProfile || user.facultyProfile.approvalStatus !== "APPROVED")) {
    return null;
  }

  return user;
}

export async function canAccessStudent(user: CurrentUser, studentId: number): Promise<boolean> {
  if (user.role === "ADMIN") {
    return true;
  }

  if (user.role === "STUDENT") {
    const profile = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { userId: true },
    });
    return profile !== null && profile.userId === user.id;
  }

  if (user.role === "FACULTY" && user.facultyProfile) {
    const [assignment, student] = await Promise.all([
      prisma.facultyStudentAssignment.findUnique({
        where: {
          facultyId_studentId: {
            facultyId: user.facultyProfile.id,
            studentId,
          },
        },
        select: { id: true },
      }),
      prisma.studentProfile.findUnique({
        where: { id: studentId },
        select: { branch: true },
      }),
    ]);
    if (assignment) return true;
    if (
      student?.branch &&
      user.facultyProfile.department &&
      student.branch.trim().toLowerCase() === user.facultyProfile.department.trim().toLowerCase()
    ) {
      return true;
    }
    return false;
  }

  if (user.role === "RECRUITER" && user.recruiterProfile) {
    const app = await prisma.application.findFirst({
      where: {
        studentId,
        drive: { companyId: user.recruiterProfile.companyId },
      },
      select: { id: true },
    });
    return app !== null;
  }

  return false;
}

function hasExplicitValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "string" && raw.trim() === "") return false;
  return true;
}

export async function resolveStudentId(
  user: CurrentUser,
  requestedRaw: unknown
): Promise<{ studentId: number } | { error: string; status: number }> {
  const requestedProvided = hasExplicitValue(requestedRaw);
  const requestedId = requestedProvided ? parseId(requestedRaw) : null;

  if (requestedProvided && requestedId === null) {
    return { error: "Valid studentId is required", status: 400 };
  }

  if (user.role === "ADMIN" || user.role === "FACULTY" || user.role === "RECRUITER") {
    if (requestedId === null) {
      return { error: "Valid studentId is required", status: 400 };
    }
    const student = await prisma.studentProfile.findUnique({
      where: { id: requestedId },
      select: { id: true },
    });
    if (!student) {
      return { error: "Student not found", status: 404 };
    }
    const allowed = await canAccessStudent(user, student.id);
    if (!allowed) {
      return { error: "You are not authorized to access this student's records", status: 403 };
    }
    return { studentId: student.id };
  }

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) {
    return { error: "Please create your profile first", status: 404 };
  }
  if (requestedId !== null && requestedId !== profile.id) {
    return { error: "You cannot access another student's records", status: 403 };
  }
  return { studentId: profile.id };
}
