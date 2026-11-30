"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";

type ApplicationStatus =
  | "APPLIED"
  | "UNDER_REVIEW"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "SELECTED"
  | "REJECTED"
  | "WITHDRAWN";

type Application = {
  id: number;
  status: ApplicationStatus;
  adminNote: string | null;
  appliedAt: string;
  updatedAt: string;
  drive: {
    id: number;
    jobRole: string;
    ctcLpa: number | null;
    location: string | null;
    status: string;
    company: { name: string };
  };
  history: { id: number; status: ApplicationStatus; note: string | null; createdAt: string }[];
};

const STATUS_BADGE: Record<ApplicationStatus, { tone: "blue" | "yellow" | "red" | "green" | "gray"; label: string }> = {
  APPLIED: { tone: "blue", label: "Applied" },
  UNDER_REVIEW: { tone: "yellow", label: "Under Review" },
  SHORTLISTED: { tone: "yellow", label: "Shortlisted" },
  INTERVIEW: { tone: "blue", label: "Interview" },
  SELECTED: { tone: "green", label: "Selected" },
  REJECTED: { tone: "red", label: "Rejected" },
  WITHDRAWN: { tone: "gray", label: "Withdrawn" },
};

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/applications");
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Could not load applications");
          return;
        }
        setApplications(data);
      } catch {
        setError("Could not reach the server");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleWithdraw(app: Application) {
    if (!window.confirm(`Withdraw your application for ${app.drive.company.name} (${app.drive.jobRole})?`)) return;
    setError("");
    setMessage("");
    setWithdrawingId(app.id);
    try {
      const response = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: app.id, status: "WITHDRAWN" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not withdraw application");
        return;
      }
      setApplications((prev) => prev.map((a) => (a.id === data.id ? data : a)));
      setMessage("Application withdrawn.");
    } catch {
      setError("Could not reach the server");
    } finally {
      setWithdrawingId(null);
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error && applications.length === 0) {
    return (
      <div>
        <p className="rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</p>
        <Link href="/student/profile" className="mt-3 inline-block text-blue-600 hover:underline">
          Go to profile
        </Link>
      </div>
    );
  }

  const selected = applications.filter((a) => a.status === "SELECTED");

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">My Applications</h1>
      <p className="text-sm text-gray-500">{applications.length} total application(s)</p>

      {error && <p className="mt-3 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {message && <p className="mt-3 rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">{message}</p>}

      {selected.length > 0 && (
        <div className="mt-4 rounded-lg border border-green-300 bg-green-50 p-4 text-green-900">
          <p className="font-semibold">🎉 Congratulations on your placement selection!</p>
          <p className="mt-1 text-sm">
            Selected for:{" "}
            {selected.map((s) => `${s.drive.company.name} (${s.drive.jobRole})`).join(", ")}
          </p>
        </div>
      )}

      {applications.length === 0 ? (
        <p className="mt-4 text-gray-500">
          You have not applied to any recruitment drives yet.{" "}
          <Link href="/student/companies" className="text-blue-600 hover:underline">
            Browse active drives
          </Link>
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {applications.map((app) => {
            const badge = STATUS_BADGE[app.status] ?? { tone: "gray" as const, label: app.status };
            const canWithdraw = app.status === "APPLIED" || app.status === "UNDER_REVIEW";

            return (
              <div key={app.id} className="rounded-lg border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">{app.drive.company.name}</p>
                    <p className="text-sm text-gray-600">{app.drive.jobRole}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {app.drive.ctcLpa !== null ? `${app.drive.ctcLpa} LPA` : "Package TBA"} ·{" "}
                      {app.drive.location ?? "Location TBA"} · Applied{" "}
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </div>

                {app.adminNote && (
                  <p className="mt-3 rounded bg-gray-50 px-3 py-2 text-xs text-gray-700">
                    Placement Cell note: {app.adminNote}
                  </p>
                )}

                {app.history.length > 0 && (
                  <div className="mt-3 rounded border bg-gray-50 p-3 text-xs text-gray-600">
                    <p className="font-semibold text-gray-700 mb-1">Status Timeline</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {app.history.map((h, idx) => (
                        <span key={h.id} className="inline-flex items-center gap-1">
                          {idx > 0 && <span className="text-gray-400">→</span>}
                          <span className="font-medium">{STATUS_BADGE[h.status]?.label ?? h.status}</span>
                          <span className="text-gray-400">({new Date(h.createdAt).toLocaleDateString()})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/student/companies/${app.drive.id}`}
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    View drive details →
                  </Link>
                  {canWithdraw && (
                    <button
                      onClick={() => handleWithdraw(app)}
                      disabled={withdrawingId === app.id}
                      className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {withdrawingId === app.id ? "Withdrawing..." : "Withdraw Application"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
