import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import PortalShell from "@/app/components/PortalShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?as=admin");
  if (user.role !== "ADMIN") redirect("/student");
  return (
    <PortalShell role="ADMIN" email={user.email}>
      {children}
    </PortalShell>
  );
}