import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(getDashboardPath(user.role));

  const { as } = await searchParams;
  const portalHint =
    as === "admin" || as === "recruiter" || as === "faculty" || as === "student"
      ? as
      : "student";

  return <LoginForm initialPortal={portalHint} />;
}
