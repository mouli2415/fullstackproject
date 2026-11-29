import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { parseId } from "@/lib/api";

export type CurrentUser = {
  id: number;
  email: string;
  role: "STUDENT" | "ADMIN";
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }
  return prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, role: true },
  });
}

// Admin: any student. Student: only their own profile.
export async function canAccessStudent(user: CurrentUser, studentId: number) {
  if (user.role === "ADMIN") {
    return true;
  }
  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentId },
    select: { userId: true },
  });
  return profile !== null && profile.userId === user.id;
}

function hasExplicitValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "string" && raw.trim() === "") return false;
  return true;
}

// Student: uses own profile from session, and rejects explicit attempts to read another student's id.
// Admin: must specify a valid existing studentId.
export async function resolveStudentId(
  user: CurrentUser,
  requestedRaw: unknown
): Promise<{ studentId: number } | { error: string; status: number }> {
  const requestedProvided = hasExplicitValue(requestedRaw);
  const requestedId = requestedProvided ? parseId(requestedRaw) : null;

  if (requestedProvided && requestedId === null) {
    return { error: "Valid studentId is required", status: 400 };
  }

  if (user.role === "ADMIN") {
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