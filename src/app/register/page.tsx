import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import RegisterForm from "./RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(getDashboardPath(user.role));

  const { role } = await searchParams;
  const initialRole =
    role === "recruiter" || role === "faculty" || role === "student" ? role : "student";

  return <RegisterForm initialRole={initialRole} />;
}
