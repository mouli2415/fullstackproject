"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, ELIGIBILITY_BADGE } from "@/app/components/ui";

type Result = {
  driveId: number;
  company: string;
  jobRole: string;
  jobType: string | null;
  workMode: string | null;
  ctcLpa: number | null;
  location: string | null;
  lastDate: string | null;
  status: string;
  minCgpa: number;
  maxActiveBacklogs: number;
  eligibleBranches: string[];
  eligibility: { status: string; reasons: string[] };
  applicationStatus: string | null;
};

const DRIVE_BADGE: Record<string, { tone: "green" | "blue" | "gray" | "yellow"; label: string }> = {
  APPROVED: { tone: "green", label: "Approved" },
  ACTIVE: { tone: "green", label: "Active" },
  UPCOMING: { tone: "blue", label: "Upcoming" },
  CLOSED: { tone: "gray", label: "Closed" },
  COMPLETED: { tone: "gray", label: "Completed" },
  DRAFT: { tone: "yellow", label: "Draft" },
};

const APP_BADGE: Record<string, { tone: "blue" | "yellow" | "red" | "green" | "gray"; label: string }> = {
  APPLIED: { tone: "blue", label: "Applied" },
  UNDER_REVIEW: { tone: "yellow", label: "Under Review" },
  SHORTLISTED: { tone: "yellow", label: "Shortlisted" },
  INTERVIEW: { tone: "blue", label: "Interview" },
  SELECTED: { tone: "green", label: "Selected" },
  REJECTED: { tone: "red", label: "Rejected" },
  WITHDRAWN: { tone: "gray", label: "Withdrawn" },
};

export default function CompaniesPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "eligible">("all");
  const [appFilter, setAppFilter] = useState<"all" | "applied" | "not_applied">("all");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/eligibility");
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Could not load companies");
          return;
        }
        // Only show approved/active drives to students
        setResults(
          (data.results as Result[]).filter((r) => r.status === "APPROVED" || r.status === "ACTIVE")
        );
      } catch {
        setError("Could not reach the server");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error) {
    return (
      <div>
        <p className="rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</p>
        <Link href="/student/profile" className="mt-3 inline-block text-blue-600 hover:underline">
          Go to profile
        </Link>
      </div>
    );
  }

  const filtered = results.filter((r) => {
    if (filter === "active" && r.status !== "APPROVED" && r.status !== "ACTIVE") return false;
    if (filter === "eligible" && r.eligibility.status !== "eligible") return false;
    if (appFilter === "applied" && !r.applicationStatus) return false;
    if (appFilter === "not_applied" && r.applicationStatus) return false;
    if (query.trim() !== "") {
      const q = query.trim().toLowerCase();
      return (
        r.company.toLowerCase().includes(q) ||
        r.jobRole.toLowerCase().includes(q) ||
        (r.location ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Companies & Drives</h1>
          <p className="text-sm text-gray-500">{results.length} published recruitment drives</p>
        </div>
        {results.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, location..."
              className="rounded border bg-white px-3 py-1.5 text-sm"
            />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as "all" | "active" | "eligible")}
              className="rounded border bg-white px-3 py-1.5 text-sm"
            >
              <option value="all">All drives</option>
              <option value="active">Active only</option>
              <option value="eligible">Eligible only</option>
            </select>
            <select
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value as "all" | "applied" | "not_applied")}
              className="rounded border bg-white px-3 py-1.5 text-sm"
            >
              <option value="all">All application statuses</option>
              <option value="applied">Applied</option>
              <option value="not_applied">Not applied</option>
            </select>
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <p className="mt-4 text-gray-500">No drives have been published yet.</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 text-gray-500">No matching drives found.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filtered.map((r) => {
            const eBadge = ELIGIBILITY_BADGE[r.eligibility.status] ?? { tone: "gray" as const, text: r.eligibility.status };
            const dBadge = DRIVE_BADGE[r.status] ?? { tone: "gray" as const, label: r.status };
            const aBadge = r.applicationStatus ? APP_BADGE[r.applicationStatus] : null;

            return (
              <div key={r.driveId} className="rounded-lg border bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">{r.company}</p>
                    <p className="text-sm text-gray-600">{r.jobRole}</p>
                    {(r.jobType || r.workMode) && (
                      <p className="mt-0.5 text-xs text-gray-500">
                        {[r.jobType, r.workMode].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <Badge tone={dBadge.tone}>{dBadge.label}</Badge>
                </div>
                <div className="mt-3 text-sm text-gray-600">
                  <p>Package: {r.ctcLpa !== null ? `${r.ctcLpa} LPA` : "Not announced"}</p>
                  <p>Location: {r.location ?? "Not specified"}</p>
                  <p>Deadline: {r.lastDate ? new Date(r.lastDate).toLocaleDateString() : "Not specified"}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Min CGPA {r.minCgpa}+ · Max {r.maxActiveBacklogs} backlog(s)
                    {r.eligibleBranches.length > 0 ? ` · ${r.eligibleBranches.join(", ")}` : ""}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={eBadge.tone}>{eBadge.text}</Badge>
                    {aBadge && <Badge tone={aBadge.tone}>{aBadge.label}</Badge>}
                  </div>
                  <Link href={`/student/companies/${r.driveId}`} className="text-sm font-medium text-blue-600 hover:underline">
                    View details →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
