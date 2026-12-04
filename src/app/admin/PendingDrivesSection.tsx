"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type PendingDrive = {
  id: number;
  jobRole: string;
  jobType: string | null;
  workMode: string | null;
  details: string | null;
  ctcLpa: number | null;
  location: string | null;
  minCgpa: number;
  maxActiveBacklogs: number;
  minTenthPercent: number | null;
  minTwelfthPercent: number | null;
  eligibleBranches: string[];
  eligibleGradYears: number[];
  lastDate: string | null;
  driveDate: string | null;
  vacancies: number | null;
  status: string;
  company: { id: number; name: string; industry: string | null };
  requirements: { id: number; requiredLevel: number; skill: { name: string } }[];
  createdByRecruiter: {
    id: number;
    name: string;
    designation: string | null;
    phone: string | null;
    user: { email: string } | null;
  } | null;
};

const LEVEL_LABELS: Record<number, string> = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

export default function PendingDrivesSection() {
  const router = useRouter();
  const [drives, setDrives] = useState<PendingDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/drives?status=PENDING")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load pending drives");
        setDrives(data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  async function handleDecision(driveId: number, action: "APPROVE" | "REJECT") {
    setError("");
    setMessage("");
    setBusyId(driveId);
    try {
      const res = await fetch("/api/drives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          action,
          rejectionReason: action === "REJECT" ? (reasons[driveId] ?? "") : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process drive approval");
        return;
      }
      setDrives((prev) => prev.filter((d) => d.id !== driveId));
      setMessage(
        action === "APPROVE"
          ? "Placement drive approved and published to students."
          : "Placement drive rejected."
      );
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Drive Approvals ({drives.length} Pending)
          </h2>
          <p className="text-xs text-slate-500">
            Review recruiter-submitted placement drives before they become visible to students.
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {message}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading pending drives...</p>
      ) : drives.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No pending placement drives awaiting approval.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {drives.map((d) => (
            <div key={d.id} className="rounded-lg border border-amber-200 bg-amber-50/30 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {d.company.name} — {d.jobRole}
                    </h3>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      Pending Approval
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Package: <strong>{d.ctcLpa ? `${d.ctcLpa} LPA` : "Not specified"}</strong> ·{" "}
                    {d.jobType || "Full-time"} · {d.workMode || "On-site"}
                    {d.location ? ` · ${d.location}` : ""}
                    {d.vacancies ? ` · ${d.vacancies} vacancies` : ""}
                  </p>
                </div>

                {d.createdByRecruiter && (
                  <div className="rounded border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">
                      Recruiter: {d.createdByRecruiter.name}
                    </p>
                    <p>
                      {d.createdByRecruiter.designation || "Recruiter"} ·{" "}
                      {d.createdByRecruiter.user?.email || ""}
                      {d.createdByRecruiter.phone ? ` · ${d.createdByRecruiter.phone}` : ""}
                    </p>
                  </div>
                )}
              </div>

              {d.details && (
                <p className="mt-2 text-sm text-slate-700">{d.details}</p>
              )}

              <div className="mt-3 grid gap-2 rounded border border-slate-200 bg-white p-3 text-xs text-slate-700 sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">Eligibility:</span>{" "}
                  Min CGPA <strong>{d.minCgpa}</strong> · Max Backlogs{" "}
                  <strong>{d.maxActiveBacklogs}</strong>
                  {d.minTenthPercent ? ` · 10th ≥ ${d.minTenthPercent}%` : ""}
                  {d.minTwelfthPercent ? ` · 12th ≥ ${d.minTwelfthPercent}%` : ""}
                </div>
                <div>
                  <span className="text-slate-500">Branches / Batch:</span>{" "}
                  {d.eligibleBranches.length > 0 ? d.eligibleBranches.join(", ") : "All"} ·{" "}
                  {d.eligibleGradYears.length > 0 ? d.eligibleGradYears.join(", ") : "All"}
                </div>
                <div>
                  <span className="text-slate-500">Dates:</span>{" "}
                  Deadline: {d.lastDate ? new Date(d.lastDate).toLocaleDateString() : "Open"} ·
                  Drive: {d.driveDate ? new Date(d.driveDate).toLocaleDateString() : "TBD"}
                </div>
              </div>

              {d.requirements.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-600">Required Skills:</span>
                  {d.requirements.map((r) => (
                    <span
                      key={r.id}
                      className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800"
                    >
                      {r.skill.name} ({LEVEL_LABELS[r.requiredLevel] ?? `L${r.requiredLevel}`})
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                <input
                  type="text"
                  value={reasons[d.id] ?? ""}
                  onChange={(e) =>
                    setReasons((prev) => ({ ...prev, [d.id]: e.target.value }))
                  }
                  placeholder="Optional rejection reason..."
                  className="min-w-[220px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={busyId === d.id}
                  onClick={() => handleDecision(d.id, "APPROVE")}
                  className="rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve Drive
                </button>
                <button
                  type="button"
                  disabled={busyId === d.id}
                  onClick={() => handleDecision(d.id, "REJECT")}
                  className="rounded-md border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  Reject Drive
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
