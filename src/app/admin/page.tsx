import Link from "next/link";
import StatCard from "@/app/components/StatCard";
import { Badge } from "@/app/components/ui";
import { getAdminStats } from "@/lib/adminStats";
import PendingDrivesSection from "./PendingDrivesSection";

export const dynamic = "force-dynamic";

const STATUS_COLOR: Record<string, "green" | "yellow" | "blue" | "gray" | "red"> = {
  APPROVED: "green",
  ACTIVE: "green",
  PENDING: "yellow",
  UPCOMING: "yellow",
  CLOSED: "gray",
  COMPLETED: "blue",
  REJECTED: "red",
  DRAFT: "red",
};

const READINESS_BANDS = [
  { key: "strong" as const, label: "Strong (≥75%)", color: "bg-green-500" },
  { key: "developing" as const, label: "Developing (50–74%)", color: "bg-blue-500" },
  { key: "needs_work" as const, label: "Needs Work (<50%)", color: "bg-yellow-500" },
  { key: "insufficient" as const, label: "Insufficient Evidence", color: "bg-gray-400" },
];

export default async function AdminDashboard() {
  const s = await getAdminStats();
  const totalPairs = Object.values(s.readiness).reduce((a, b) => a + b, 0);
  const placementPct = s.totals.students > 0
    ? Math.round((s.totals.selected / s.totals.students) * 100)
    : 0;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Placement Cell Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Real-time overview of all placement activities</p>
        </div>
        <Link href="/admin/drives" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          + New Drive
        </Link>
      </div>

      {/* Key Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <StatCard label="Students" value={String(s.totals.students)} />
        <StatCard label="Verified" value={String(s.totals.verifiedStudents)} />
        <StatCard label="Companies" value={String(s.totals.companies)} />
        <StatCard label="Total Drives" value={String(s.totals.drives)} />
        <StatCard label="Active Drives" value={String(s.totals.activeDrives)} />
        <StatCard label="Applications" value={String(s.totals.applications)} />
        <StatCard label="Selected" value={String(s.totals.selected)} />
        <StatCard label="Placed %" value={`${placementPct}%`} />
      </div>

      {/* Quick links */}
      <div className="mt-4 flex flex-wrap gap-3">
        {(s.totals.pendingRecruiters > 0 || s.totals.pendingFaculty > 0) && (
          <Link href="/admin/approvals" className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100">
            {s.totals.pendingRecruiters + s.totals.pendingFaculty} account approval(s) pending → review
          </Link>
        )}
        {s.totals.pendingProofs > 0 && (
          <Link href="/admin/students" className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100">
            {s.totals.pendingProofs} proof{s.totals.pendingProofs > 1 ? "s" : ""} awaiting review
          </Link>
        )}
        <Link href="/admin/approvals" className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
          {s.totals.approvedRecruiters} Recruiters · {s.totals.approvedFaculty} Faculty
        </Link>
        <Link href="/admin/applications" className="inline-flex items-center gap-1 rounded-full border border-blue-300 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100">
          {s.totals.shortlisted} shortlisted → manage
        </Link>
        <Link href="/admin/drives" className="inline-flex items-center gap-1 rounded-full border border-green-300 bg-green-50 px-3 py-1 text-xs font-medium text-green-700 hover:bg-green-100">
          {s.totals.activeDrives} active drives
        </Link>
      </div>

      {/* Drive status breakdown */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Object.entries(s.drivesByStatus).map(([status, count]) => (
          <div key={status} className="rounded-lg border bg-white p-4 text-center shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{status}</p>
            <p className="mt-2 text-3xl font-bold">{count}</p>
          </div>
        ))}
      </div>

      {/* Drive Approvals Section */}
      <PendingDrivesSection />

      {/* Per-drive eligibility table */}
      <h2 className="mt-8 mb-3 text-lg font-semibold">Eligibility by Drive</h2>
      {s.perDrive.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center text-gray-500 shadow-sm">
          <p>No drives yet. <Link href="/admin/drives" className="text-blue-600 hover:underline">Create the first drive →</Link></p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Drive</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Apps</th>
                <th className="px-4 py-3 text-right">Eligible</th>
                <th className="px-4 py-3 text-right">Not Eligible</th>
                <th className="px-4 py-3 text-right">Unverified</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {s.perDrive.map((d) => (
                <tr key={d.driveId} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{d.company} – {d.jobRole}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_COLOR[d.status] ?? "gray"}>{d.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">{d.applications}</td>
                  <td className="px-4 py-3 text-right text-green-600">{d.eligible}</td>
                  <td className="px-4 py-3 text-right text-red-500">{d.notEligible}</td>
                  <td className="px-4 py-3 text-right text-yellow-600">{d.unverified}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Readiness + Skill Gaps */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Readiness bands */}
        <div className="rounded-lg border bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Student Readiness Distribution</h2>
          <p className="mt-1 text-xs text-gray-500">Based on skill assessments vs. drive requirements</p>
          {totalPairs === 0 ? (
            <p className="mt-4 text-sm text-gray-400">Add skill requirements to drives to see readiness data.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {READINESS_BANDS.map((b) => {
                const n = s.readiness[b.key];
                const pct = Math.round((n / totalPairs) * 100);
                return (
                  <div key={b.key}>
                    <div className="flex justify-between text-sm">
                      <span>{b.label}</span>
                      <span className="text-gray-500">{n} ({pct}%)</span>
                    </div>
                    <div className="mt-1 h-2.5 rounded-full bg-gray-100">
                      <div className={`h-2.5 rounded-full ${b.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Common skill gaps */}
        <div className="rounded-lg border bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Most Common Skill Gaps</h2>
          <p className="mt-1 text-xs text-gray-500">Skills where the most students are below the required level</p>
          {s.commonGaps.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No skill gaps identified yet.</p>
          ) : (
            <ul className="mt-4 divide-y text-sm">
              {s.commonGaps.map((g) => (
                <li key={g.skill} className="flex items-center justify-between py-2">
                  <span className="font-medium">{g.skill}</span>
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                    {g.students} student{g.students !== 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t pt-4 text-sm text-gray-600">
            Preparation tasks completed: <strong>{s.totals.tasksDone}</strong> of <strong>{s.totals.tasksTotal}</strong>
          </div>
        </div>
      </div>

      {/* Application funnel */}
      <div className="mt-6 rounded-lg border bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Application Funnel</h2>
        <div className="mt-4 flex flex-wrap gap-6 text-center">
          {[
            { label: "Applied", value: s.totals.applications, color: "text-blue-600" },
            { label: "Shortlisted / Interview", value: s.totals.shortlisted, color: "text-yellow-600" },
            { label: "Selected", value: s.totals.selected, color: "text-green-600" },
            { label: "Rejected", value: s.totals.rejected, color: "text-red-500" },
          ].map((item) => (
            <div key={item.label}>
              <p className={`text-3xl font-bold ${item.color}`}>{item.value}</p>
              <p className="mt-1 text-xs text-gray-500">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
