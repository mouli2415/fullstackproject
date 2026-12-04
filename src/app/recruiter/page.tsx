"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type DashboardData = {
  company: {
    id: number;
    name: string;
    industry: string | null;
    location: string | null;
    website: string | null;
  } | null;
  recruiter: {
    name: string;
    designation: string | null;
  };
  stats: {
    totalDrives: number;
    activeDrives: number;
    totalApplications: number;
    pendingApplications: number;
    shortlistedCandidates: number;
    selectedCandidates: number;
    rejectedCandidates: number;
  };
  drives: {
    id: number;
    jobRole: string;
    ctcLpa: number | null;
    status: string;
    lastDate: string | null;
    _count: { applications: number; requirements: number };
  }[];
  recentActivities: {
    applicationId: number;
    studentName: string;
    branch: string | null;
    cgpa: number | null;
    jobRole: string;
    status: string;
    appliedAt: string;
    updatedAt: string;
  }[];
};

const STATUS_BADGE: Record<string, string> = {
  APPLIED: "bg-slate-100 text-slate-700",
  UNDER_REVIEW: "bg-blue-50 text-blue-700",
  SHORTLISTED: "bg-indigo-50 text-indigo-700",
  INTERVIEW: "bg-amber-50 text-amber-700",
  SELECTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
  WITHDRAWN: "bg-slate-100 text-slate-500",
};

export default function RecruiterDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/recruiter/dashboard")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load dashboard");
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading recruiter dashboard...</p>;
  }
  if (error || !data) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Could not load dashboard"}
      </div>
    );
  }

  const { stats, company, recruiter, drives, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {company?.name ?? "Company"} — Recruiter Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, {recruiter.name}
            {recruiter.designation ? ` (${recruiter.designation})` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/recruiter/drives"
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Manage Drives
          </Link>
          <Link
            href="/recruiter/applications"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Review Applications
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Job Openings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalDrives}</p>
          <p className="mt-1 text-xs text-slate-500">{stats.activeDrives} active</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Applications</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalApplications}</p>
          <p className="mt-1 text-xs text-slate-500">Across all drives</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Pending Review</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">{stats.pendingApplications}</p>
          <p className="mt-1 text-xs text-slate-500">Applied / Under Review</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Shortlisted</p>
          <p className="mt-2 text-2xl font-bold text-indigo-700">{stats.shortlistedCandidates}</p>
          <p className="mt-1 text-xs text-slate-500">Shortlisted / Interview</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Selected</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.selectedCandidates}</p>
          <p className="mt-1 text-xs text-slate-500">{stats.rejectedCandidates} rejected</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Your Placement Drives</h2>
            <Link href="/recruiter/drives" className="text-xs font-medium text-blue-700 hover:underline">
              View all
            </Link>
          </div>
          {drives.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No placement drives created yet. Create your first drive to start receiving applications.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">CTC</th>
                    <th className="py-2 pr-3">Applicants</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {drives.slice(0, 6).map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{d.jobRole}</td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {d.ctcLpa ? `${d.ctcLpa} LPA` : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{d._count.applications}</td>
                      <td className="py-2.5">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            d.status === "PENDING"
                              ? "bg-amber-50 text-amber-800"
                              : d.status === "APPROVED" || d.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700"
                                : d.status === "REJECTED"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {d.status === "PENDING"
                            ? "Pending Approval"
                            : d.status === "APPROVED" || d.status === "ACTIVE"
                              ? "Approved"
                              : d.status === "REJECTED"
                                ? "Rejected"
                                : d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Recruitment Activities</h2>
            <Link href="/recruiter/applications" className="text-xs font-medium text-blue-700 hover:underline">
              Manage
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No applications received yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentActivities.map((act) => (
                <div key={act.applicationId} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{act.studentName}</p>
                    <p className="text-xs text-slate-500">
                      {act.jobRole} · {act.branch || "N/A"} · CGPA {act.cgpa?.toFixed(2) ?? "N/A"}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      STATUS_BADGE[act.status] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {act.status.replace("_", " ")}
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
