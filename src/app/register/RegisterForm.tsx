"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { COLLEGE_NAME, PORTAL_NAME } from "@/lib/config";

type RegisterRole = "student" | "recruiter" | "faculty";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BRANCHES = ["CSE", "IT", "ECE", "EEE", "ME", "Civil", "Other"];

export default function RegisterForm({ initialRole = "student" }: { initialRole?: RegisterRole }) {
  const router = useRouter();
  const [role, setRole] = useState<RegisterRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Shared / Student / Faculty / Recruiter fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  // Student fields
  const [branch, setBranch] = useState("CSE");
  const [year, setYear] = useState("4");
  const [graduationYear, setGraduationYear] = useState("2026");
  const [enrollmentNo, setEnrollmentNo] = useState("");

  // Recruiter fields
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [designation, setDesignation] = useState("");
  const [description, setDescription] = useState("");

  // Faculty fields
  const [department, setDepartment] = useState("CSE");
  const [employeeId, setEmployeeId] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Enter a valid email address");
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError("Password must be 8 to 72 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (role === "recruiter") {
      if (!name.trim()) {
        setError("Full name is required");
        return;
      }
      if (!companyName.trim()) {
        setError("Company name is required");
        return;
      }
    }

    if (role === "faculty") {
      if (!name.trim()) {
        setError("Full name is required");
        return;
      }
      if (!department.trim()) {
        setError("Department is required");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        role: role.toUpperCase(),
        email: trimmedEmail,
        password,
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
      };

      if (role === "student") {
        if (name.trim()) {
          payload.branch = branch;
          payload.year = Number(year);
          payload.graduationYear = Number(graduationYear);
          if (enrollmentNo.trim()) payload.enrollmentNo = enrollmentNo.trim();
        }
      } else if (role === "recruiter") {
        payload.companyName = companyName.trim();
        payload.industry = industry.trim();
        payload.website = website.trim();
        payload.location = location.trim();
        payload.designation = designation.trim();
        payload.description = description.trim();
      } else if (role === "faculty") {
        payload.department = department.trim();
        payload.designation = designation.trim();
        payload.employeeId = employeeId.trim();
      }

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not create account");
        return;
      }

      if (data.requiresApproval) {
        setSuccessMessage(
          data.message ||
            "Registration submitted! Your account is pending Admin approval before you can log in."
        );
        return;
      }

      router.push(data.redirectTo || "/student");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 text-center">
          <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
            {PORTAL_NAME}
          </Link>
          <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
            {COLLEGE_NAME}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-lg font-semibold text-slate-900">Create an Account</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select your role to register on the placement portal.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-1 rounded-md bg-slate-100 p-1 text-xs font-medium">
            {(["student", "recruiter", "faculty"] as RegisterRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError("");
                  setSuccessMessage("");
                }}
                className={`rounded py-2 capitalize transition-colors ${
                  role === r
                    ? "bg-white text-blue-700 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {successMessage ? (
            <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="text-sm font-semibold text-emerald-900">Registration Submitted</h2>
              <p className="mt-2 text-sm text-emerald-800">{successMessage}</p>
              <p className="mt-3 text-xs text-emerald-700">
                Once the Placement Cell Admin approves your registration, you can log in with your email and password.
              </p>
              <div className="mt-4">
                <Link
                  href={`/login?as=${role}`}
                  className="inline-block rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {role !== "student" && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {role === "recruiter" ? "Recruiter" : "Faculty"} accounts require Placement Cell Admin approval before login.
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                    Full Name {role !== "student" ? "*" : "(Optional now, can complete in profile)"}
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    required={role !== "student"}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                    Email Address *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    required
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              {role === "student" && name.trim() !== "" && (
                <div className="grid gap-4 rounded-md border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Branch</label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Enrollment No</label>
                    <input
                      type="text"
                      value={enrollmentNo}
                      onChange={(e) => setEnrollmentNo(e.target.value)}
                      placeholder="e.g. EN2023001"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Current Year</label>
                    <select
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      {[1, 2, 3, 4].map((y) => (
                        <option key={y} value={y}>Year {y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Graduation Year</label>
                    <input
                      type="number"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>
              )}

              {role === "recruiter" && (
                <div className="grid gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">Company Name *</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Technologies"
                      required
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Industry</label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="e.g. Software / FinTech"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Your Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Talent Acquisition Lead"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Company Website</label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://company.com"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Location / Phone</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Bangalore"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">Company Description</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief overview of your organization"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {role === "faculty" && (
                <div className="grid gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Department *</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Employee ID</label>
                    <input
                      type="text"
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder="e.g. FAC-CSE-012"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Assistant Professor"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit number"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                    Password *
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    minLength={8}
                    maxLength={72}
                    required
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700">
                    Confirm Password *
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    minLength={8}
                    maxLength={72}
                    required
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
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
                {submitting ? "Creating Account..." : "Create Account"}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href={role === "student" ? "/login" : `/login?as=${role}`}
              className="font-semibold text-blue-700 hover:underline"
            >
              Login
            </Link>
          </p>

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
