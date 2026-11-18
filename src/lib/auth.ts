import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type CurrentUser = {
  id: number;
  email: string;
  role: "STUDENT" | "ADMIN";
};

// Returns the logged-in user (with the CURRENT role from the database), or null.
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

// Can this user see or change data that belongs to this student profile?
// Admin: always. Student: only if the profile belongs to them.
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