import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import PortalShell from "@/app/components/PortalShell";

export default async function FacultyLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?as=faculty");
  if (user.role !== "FACULTY") redirect(getDashboardPath(user.role));
  return (
    <PortalShell
      role="FACULTY"
      email={user.email}
      subtitle={
        user.facultyProfile
          ? `${user.facultyProfile.name} (${user.facultyProfile.department})`
          : undefined
      }
    >
      {children}
    </PortalShell>
  );
}
