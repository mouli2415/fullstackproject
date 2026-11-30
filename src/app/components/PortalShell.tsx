"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { COLLEGE_NAME, PORTAL_NAME } from "@/lib/config";
import type { UserRole } from "@/lib/auth";

const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: "Student Portal",
  ADMIN: "Placement Cell (Admin)",
  RECRUITER: "Recruiter Portal",
  FACULTY: "Faculty Portal",
};

const ROOT_PATHS: Record<UserRole, string> = {
  STUDENT: "/student",
  ADMIN: "/admin",
  RECRUITER: "/recruiter",
  FACULTY: "/faculty",
};

const MENUS: Record<UserRole, { href: string; label: string }[]> = {
  STUDENT: [
    { href: "/student", label: "Dashboard" },
    { href: "/student/profile", label: "My Profile" },
    { href: "/student/skills", label: "Skills & Proofs" },
    { href: "/student/companies", label: "Placement Drives" },
    { href: "/student/applications", label: "My Applications" },
    { href: "/student/planner", label: "Preparation Planner" },
    { href: "/student/progress", label: "Readiness & Progress" },
  ],
  ADMIN: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/approvals", label: "Approvals & Faculty" },
    { href: "/admin/companies", label: "Companies" },
    { href: "/admin/drives", label: "Placement Drives" },
    { href: "/admin/applications", label: "Applications" },
    { href: "/admin/students", label: "Students" },
    { href: "/admin/requirements", label: "Skills & Requirements" },
  ],
  RECRUITER: [
    { href: "/recruiter", label: "Dashboard" },
    { href: "/recruiter/company", label: "Company Profile" },
    { href: "/recruiter/drives", label: "Placement Drives" },
    { href: "/recruiter/applications", label: "Applications" },
  ],
  FACULTY: [
    { href: "/faculty", label: "Dashboard" },
    { href: "/faculty/students", label: "Students & Readiness" },
  ],
};

export default function PortalShell({
  role,
  email,
  subtitle,
  children,
}: {
  role: UserRole;
  email: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function isActive(href: string) {
    return href === ROOT_PATHS[role] ? pathname === href : pathname.startsWith(href);
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside
        className={`${
          open ? "block" : "hidden"
        } w-full shrink-0 border-r border-slate-800 bg-slate-900 p-5 text-white md:block md:min-h-screen md:w-64`}
      >
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-bold tracking-tight text-white">{PORTAL_NAME}</h2>
          <p className="mt-0.5 text-xs text-slate-400">{COLLEGE_NAME}</p>
          <span className="mt-3 inline-block rounded bg-blue-900/60 px-2.5 py-1 text-xs font-medium text-blue-200 ring-1 ring-blue-700/50">
            {ROLE_LABELS[role]}
          </span>
          {subtitle && <p className="mt-2 truncate text-xs text-slate-300">{subtitle}</p>}
        </div>

        <nav className="mt-5 flex flex-col gap-1">
          {MENUS[role].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`rounded-md px-3 py-2 text-sm transition-colors ${
                isActive(item.href)
                  ? "bg-blue-700 font-semibold text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden"
            >
              {open ? "Close" : "Menu"}
            </button>
            <span className="text-sm font-semibold text-slate-800 md:hidden">
              {ROLE_LABELS[role]}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-xs text-slate-600 sm:inline">{email}</span>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
