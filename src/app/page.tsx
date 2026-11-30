import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPath } from "@/lib/auth";
import { COLLEGE_NAME, PORTAL_NAME } from "@/lib/config";

export const dynamic = "force-dynamic";

const PORTAL_CARDS = [
  {
    role: "Students",
    description:
      "Build your academic and technical profile, check eligibility for campus drives, view skill-gap readiness, and track applications.",
    loginHref: "/login?as=student",
    registerHref: "/register?role=student",
    registerLabel: "Create Student Account",
  },
  {
    role: "Recruiters",
    description:
      "Manage your company profile, publish campus placement drives, review eligible applicants with skill-match scores, and update hiring status.",
    loginHref: "/login?as=recruiter",
    registerHref: "/register?role=recruiter",
    registerLabel: "Register as Recruiter",
  },
  {
    role: "Faculty Mentors",
    description:
      "Monitor assigned students' placement readiness, identify weak or missing skills, assign preparation tasks, and share structured feedback.",
    loginHref: "/login?as=faculty",
    registerHref: "/register?role=faculty",
    registerLabel: "Register as Faculty",
  },
];

const CAPABILITIES = [
  {
    title: "Automated Eligibility Verification",
    text: "Matches verified CGPA, backlogs, 10th/12th percentages, branch, and graduation year against each company's drive criteria.",
  },
  {
    title: "Skill-Gap & Readiness Analysis",
    text: "Evaluates assessment scores and verified project/certificate proofs against drive skill requirements to compute a transparent readiness score.",
  },
  {
    title: "End-to-End Placement Workflow",
    text: "Connects students, faculty mentors, company recruiters, and the Placement Cell in a single unified database-backed system.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect(getDashboardPath(user.role));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">{PORTAL_NAME}</p>
            <p className="text-xs font-medium text-slate-500">{COLLEGE_NAME}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-6 py-14 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
              University Campus Placement System
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Placement Skill Matcher &amp; Readiness Analyser
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600">
              A structured placement management portal for students, faculty mentors, recruiters, and the Placement Cell to track eligibility, skill readiness, and campus hiring.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?as=student"
                className="rounded-md bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Student Login
              </Link>
              <Link
                href="/register"
                className="rounded-md border border-blue-700 bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                Create Account
              </Link>
              <Link
                href="/login?as=admin"
                className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Placement Cell (Admin) Login
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-center text-lg font-semibold text-slate-900">Role-Based Portals</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {PORTAL_CARDS.map((card) => (
              <div
                key={card.role}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6"
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{card.role}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.description}</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Link
                    href={card.loginHref}
                    className="rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Login
                  </Link>
                  <Link
                    href={card.registerHref}
                    className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {card.registerLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-14">
          <div className="grid gap-5 md:grid-cols-3">
            {CAPABILITIES.map((cap) => (
              <div key={cap.title} className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900">{cap.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{cap.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-5 text-center text-xs text-slate-500">
        {PORTAL_NAME} · {COLLEGE_NAME} · Readiness scores are calculated from verified skill assessments and proofs.
      </footer>
    </div>
  );
}
