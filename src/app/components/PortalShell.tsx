"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { COLLEGE_NAME, PORTAL_NAME } from "@/lib/config";

type Role = "STUDENT" | "ADMIN";

const MENUS: Record<Role, { href: string; label: string }[]> = {
  STUDENT: [
    { href: "/student", label: "Dashboard" },
    { href: "/student/profile", label: "My Profile" },
    { href: "/student/skills", label: "Skills and Proofs" },
    { href: "/student/companies", label: "Companies" },
    { href: "/student/applications", label: "My Applications" },
    { href: "/student/planner", label: "Preparation Planner" },
    { href: "/student/progress", label: "My Progress" },
  ],
  ADMIN: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/students", label: "Students" },
    { href: "/admin/drives", label: "Drives" },
    { href: "/admin/requirements", label: "Skills and Requirements" },
    { href: "/admin/applications", label: "Applications" },
  ],
};

export default function PortalShell({
  role,
  email,
  children,
}: {
  role: Role;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function isActive(href: string) {
    return href === "/student" || href === "/admin"
      ? pathname === href
      : pathname.startsWith(href);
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
    <div className="min-h-screen bg-gray-50 md:flex">
      <aside
        className={`${open ? "block" : "hidden"} w-full bg-slate-900 p-4 text-white md:block md:min-h-screen md:w-64`}
      >
        <h2 className="text-lg font-bold">{PORTAL_NAME}</h2>
        <p className="text-xs text-slate-400">{COLLEGE_NAME}</p>
        <p className="mt-3 inline-block rounded bg-slate-700 px-2 py-0.5 text-xs">
          {role === "ADMIN" ? "Placement Cell" : "Student"}
        </p>
        <nav className="mt-6 flex flex-col gap-1">
          {MENUS[role].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`rounded px-3 py-2 text-sm hover:bg-slate-700 ${
                isActive(item.href) ? "bg-slate-700 font-semibold" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-between border-b bg-white px-4 py-3 md:px-8">
          <button
            onClick={() => setOpen(!open)}
            className="rounded border px-3 py-1 text-sm md:hidden"
          >
            Menu
          </button>
          <div className="ml-auto flex items-center gap-3 text-sm text-gray-600">
            <span className="hidden sm:inline">{email}</span>
            <button
              onClick={logout}
              disabled={loggingOut}
              className="rounded border px-3 py-1 hover:bg-gray-50 disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}