import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import PortalShell from "@/app/components/PortalShell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect(getDashboardPath(user.role));
  return (
    <PortalShell role="STUDENT" email={user.email}>
      {children}
    </PortalShell>
  );
}
