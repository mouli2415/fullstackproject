"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type FacultyDashboardData = {
  faculty: {
    name: string;
    department: string;
    designation: string | null;
  };
  stats: {
    totalAssignedStudents: number;
    totalAuthorizedStudents: number;
    averageReadinessScore: number;
    placementReadyStudents: number;
    studentsNeedingImprovement: number;
  };
  students: {
    id: number;
    name: string;
    branch: string | null;
    cgpa: number | null;
    isAssigned: boolean;
    readinessScore: number;
    readinessBand: string;
    weakSkills: string[];
    tasksDone: number;
    tasksTotal: number;
  }[];
  recentActivities: {
    id: string;
    studentId: number;
    studentName: string;
    type: string;
    detail: string;
    timestamp: string;
  }[];
};

export default function FacultyDashboardPage() {
  const [data, setData] = useState<FacultyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/faculty/dashboard")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load faculty dashboard");
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading faculty dashboard...</p>;
  if (error || !data) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Could not load dashboard"}
      </div>
    );
  }

  const { faculty, stats, students, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Faculty Mentorship Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {faculty.name} · Department of {faculty.department}
            {faculty.designation ? ` · ${faculty.designation}` : ""}
          </p>
        </div>
        <Link
          href="/faculty/students"
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Monitor All Students
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Assigned Students</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalAssignedStudents}</p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalAuthorizedStudents} total in {faculty.department} / assigned
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Avg. Readiness Score</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">{stats.averageReadinessScore}%</p>
          <p className="mt-1 text-xs text-slate-500">Calculated from verified evidence</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Placement Ready</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.placementReadyStudents}</p>
          <p className="mt-1 text-xs text-slate-500">Readiness score ≥ 75%</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Needs Improvement</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{stats.studentsNeedingImprovement}</p>
          <p className="mt-1 text-xs text-slate-500">Readiness score &lt; 50%</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Students Requiring Attention</h2>
            <Link href="/faculty/students" className="text-xs font-medium text-blue-700 hover:underline">
              View all
            </Link>
          </div>
          {students.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No students assigned or matching your department yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {[...students]
                .sort((a, b) => a.readinessScore - b.readinessScore)
                .slice(0, 6)
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <Link
                        href={`/faculty/students/${s.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                      >
                        {s.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        CGPA {s.cgpa?.toFixed(2) ?? "N/A"} · Tasks {s.tasksDone}/{s.tasksTotal}
                        {s.isAssigned ? " · Directly Assigned" : ""}
                      </p>
                    </div>
                    <div className="text-right">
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
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Student Activities</h2>
          {recentActivities.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No recent student activities recorded.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <Link
                      href={`/faculty/students/${act.studentId}`}
                      className="font-medium text-slate-900 hover:text-blue-700 hover:underline"
                    >
                      {act.studentName}
                    </Link>
                    <p className="text-xs text-slate-600">{act.detail}</p>
                  </div>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {act.type}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
