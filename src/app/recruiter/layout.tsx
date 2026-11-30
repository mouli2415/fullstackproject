import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import PortalShell from "@/app/components/PortalShell";

export default async function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?as=recruiter");
  if (user.role !== "RECRUITER") redirect(getDashboardPath(user.role));
  return (
    <PortalShell
      role="RECRUITER"
      email={user.email}
      subtitle={user.recruiterProfile?.name}
    >
      {children}
    </PortalShell>
  );
}
