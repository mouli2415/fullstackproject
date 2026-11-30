"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { COLLEGE_NAME, PORTAL_NAME } from "@/lib/config";

type PortalHint = "student" | "recruiter" | "faculty" | "admin";

const PORTAL_LABELS: Record<PortalHint, { title: string; subtitle: string }> = {
  student: { title: "Student Login", subtitle: "Access your placement dashboard, skill analysis, and drives" },
  recruiter: { title: "Recruiter Login", subtitle: "Manage company drives and review student applications" },
  faculty: { title: "Faculty Login", subtitle: "Monitor assigned students, readiness, and preparation tasks" },
  admin: { title: "Placement Cell (Admin) Login", subtitle: "System administration, approvals, and placement analytics" },
};

export default function LoginForm({ initialPortal = "student" }: { initialPortal?: PortalHint }) {
  const router = useRouter();
  const [portal, setPortal] = useState<PortalHint>(initialPortal);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (trimmedEmail === "" || password === "") {
      setError("Email and password are required");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      const target =
        data.redirectTo ||
        (data.role === "ADMIN"
          ? "/admin"
          : data.role === "RECRUITER"
            ? "/recruiter"
            : data.role === "FACULTY"
              ? "/faculty"
              : "/student");
      router.push(target);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
            {PORTAL_NAME}
          </Link>
          <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
            {COLLEGE_NAME}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 grid grid-cols-4 gap-1 rounded-md bg-slate-100 p-1 text-xs font-medium">
            {(["student", "recruiter", "faculty", "admin"] as PortalHint[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setPortal(key);
                  setError("");
                }}
                className={`rounded py-1.5 capitalize transition-colors ${
                  portal === key
                    ? "bg-white text-blue-700 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <h1 className="text-lg font-semibold text-slate-900">{PORTAL_LABELS[portal].title}</h1>
          <p className="mt-1 text-sm text-slate-600">{PORTAL_LABELS[portal].subtitle}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting ? "Signing in..." : "Login"}
            </button>
          </form>

          {portal !== "admin" && (
            <p className="mt-5 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href={portal === "student" ? "/register" : `/register?role=${portal}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                Create Account
              </Link>
            </p>
          )}
          {portal === "admin" && (
            <p className="mt-5 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold text-blue-700 hover:underline">
                Create Account
              </Link>
              <span className="mt-1 block text-xs text-slate-400">
                Admin accounts are provisioned by the Placement Cell.
              </span>
            </p>
          )}

          <div className="mt-4 border-t border-slate-100 pt-4 text-center">
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-700 hover:underline">
              ← Back to Placement Portal Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
