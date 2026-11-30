"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type FacultyStudentRow = {
  id: number;
  name: string;
  email: string | null;
  enrollmentNo: string | null;
  branch: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  academicVerified: boolean;
  isAssigned: boolean;
  readinessScore: number;
  readinessBand: string;
  averageAssessmentScore: number | null;
  weakSkills: string[];
  missingSkills: string[];
  tasksDone: number;
  tasksTotal: number;
  applicationsCount: number;
};

export default function FacultyStudentsPage() {
  const [students, setStudents] = useState<FacultyStudentRow[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "ASSIGNED" | "NEEDS_HELP" | "READY">("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/faculty/students")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not load students");
        return j;
      })
      .then(setStudents)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter((s) => {
    if (filter === "ASSIGNED" && !s.isAssigned) return false;
    if (filter === "NEEDS_HELP" && s.readinessScore >= 50) return false;
    if (filter === "READY" && s.readinessScore < 75) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.enrollmentNo && s.enrollmentNo.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Monitoring</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track assigned and department students&apos; readiness, weak skills, and preparation progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or enrollment..."
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="ALL">All Authorized Students</option>
            <option value="ASSIGNED">Directly Assigned</option>
            <option value="READY">Placement Ready (≥ 75%)</option>
            <option value="NEEDS_HELP">Needs Improvement (&lt; 50%)</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading students...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No students match the selected criteria.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Branch / CGPA</th>
                <th className="px-4 py-3">Readiness</th>
                <th className="px-4 py-3">Weak / Missing Skills</th>
                <th className="px-4 py-3">Tasks</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{s.name}</span>
                      {s.isAssigned && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          Assigned
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {s.enrollmentNo || s.email || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {s.branch || "N/A"} · CGPA {s.cgpa?.toFixed(2) ?? "N/A"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        s.readinessScore >= 75
                          ? "bg-emerald-50 text-emerald-700"
                          : s.readinessScore >= 50
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {s.readinessScore}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {s.weakSkills.slice(0, 2).map((sk) => (
                        <span key={sk} className="rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-700">
                          {sk}
                        </span>
                      ))}
                      {s.missingSkills.slice(0, 2).map((sk) => (
                        <span key={sk} className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">
                          {sk}
                        </span>
                      ))}
                      {s.weakSkills.length === 0 && s.missingSkills.length === 0 && (
                        <span className="text-xs text-slate-400">None flagged</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {s.tasksDone} / {s.tasksTotal}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/faculty/students/${s.id}`}
                      className="rounded-md border border-blue-600 bg-white px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                    >
                      Manage &amp; Mentor
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
