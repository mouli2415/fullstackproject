"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";

type ApplicationStatus = "APPLIED" | "UNDER_REVIEW" | "SHORTLISTED" | "INTERVIEW" | "SELECTED" | "REJECTED" | "WITHDRAWN";

const STATUS_BADGE: Record<ApplicationStatus, { tone: "blue" | "yellow" | "green" | "red" | "gray"; label: string }> = {
  APPLIED: { tone: "blue", label: "Applied" },
  UNDER_REVIEW: { tone: "yellow", label: "Under Review" },
  SHORTLISTED: { tone: "yellow", label: "Shortlisted" },
  INTERVIEW: { tone: "blue", label: "Interview" },
  SELECTED: { tone: "green", label: "Selected" },
  REJECTED: { tone: "red", label: "Rejected" },
  WITHDRAWN: { tone: "gray", label: "Withdrawn" },
};

type ApplicationRow = {
  id: number; status: ApplicationStatus; adminNote: string | null;
  appliedAt: string; updatedAt: string;
  student: {
    id: number; name: string; enrollmentNo: string | null; branch: string | null;
    year: number | null; cgpa: number | null; activeBacklogs: number | null;
    academicVerified: boolean; phone: string | null;
    user: { email: string } | null;
    resume: { fileName: string; size: number } | null;
  };
  drive: { id: number; jobRole: string; company: { id: number; name: string } };
  history: { id: number; status: string; note: string | null; createdAt: string }[];
};

type DriveOption = { id: number; jobRole: string; company: { name: string } };

const NEXT_STATUSES: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ["UNDER_REVIEW", "SHORTLISTED", "REJECTED"],
  UNDER_REVIEW: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "REJECTED"],
  INTERVIEW: ["SELECTED", "REJECTED"],
  SELECTED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [drives, setDrives] = useState<DriveOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [driveFilter, setDriveFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (driveFilter) params.set("driveId", driveFilter);
      if (statusFilter) params.set("status", statusFilter);
      const [aRes, dRes] = await Promise.all([
        fetch(`/api/applications?${params}`),
        fetch("/api/drives"),
      ]);
      if (!aRes.ok || !dRes.ok) throw new Error("failed");
      setApplications(await aRes.json());
      setDrives(await dRes.json());
      setLoadError("");
    } catch { setLoadError("Could not load applications"); }
    finally { setLoading(false); }
  }, [driveFilter, statusFilter]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (driveFilter) params.set("driveId", driveFilter);
    if (statusFilter) params.set("status", statusFilter);
    Promise.all([fetch(`/api/applications?${params}`), fetch("/api/drives")])
      .then(async ([aRes, dRes]) => {
        if (!aRes.ok || !dRes.ok) throw new Error("failed");
        setApplications(await aRes.json());
        setDrives(await dRes.json());
        setLoadError("");
      })
      .catch(() => setLoadError("Could not load applications"))
      .finally(() => setLoading(false));
  }, [driveFilter, statusFilter]);

  async function updateStatus(app: ApplicationRow, status: ApplicationStatus) {
    setError(""); setMessage(""); setBusyId(app.id);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: app.id, status, note: notes[app.id] ?? "" }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed"); return; }
      setMessage(`Application ${status.toLowerCase().replace("_", " ")}.`);
      await load();
    } catch { setError("Could not update"); }
    finally { setBusyId(null); }
  }

  function downloadCSV() {
    const rows = filtered.map((a) => [
      a.student.name, a.student.enrollmentNo ?? "", a.student.user?.email ?? "",
      a.student.branch ?? "", a.student.cgpa ?? "", a.student.activeBacklogs ?? "",
      a.drive.company.name, a.drive.jobRole, a.status, new Date(a.appliedAt).toLocaleDateString("en-IN"),
      a.adminNote ?? "",
    ]);
    const header = ["Name", "Enrollment", "Email", "Branch", "CGPA", "Backlogs", "Company", "Role", "Status", "Applied At", "Note"];
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "applications.csv"; a.click();
  }

  const filtered = applications.filter((a) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      a.student.name.toLowerCase().includes(q) ||
      (a.student.enrollmentNo ?? "").toLowerCase().includes(q) ||
      (a.student.user?.email ?? "").toLowerCase().includes(q) ||
      a.drive.company.name.toLowerCase().includes(q) ||
      a.drive.jobRole.toLowerCase().includes(q)
    );
  });

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Applications</h1>
          <p className="mt-1 text-sm text-gray-500">{applications.length} total applications</p>
        </div>
        <button onClick={downloadCSV} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50">
          ↓ Export CSV
        </button>
      </div>

      {message && <p className="mb-4 rounded border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loadError && <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{loadError}</p>}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or company..." className="rounded border bg-white px-3 py-1.5 text-sm" />
        <select value={driveFilter} onChange={(e) => setDriveFilter(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm">
          <option value="">All Drives</option>
          {drives.map((d) => <option key={d.id} value={d.id}>{d.company.name} – {d.jobRole}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm">
          <option value="">All Statuses</option>
          {Object.keys(STATUS_BADGE).map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-500">No applications found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Drive</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((app) => {
                const badge = STATUS_BADGE[app.status];
                const nextStatuses = NEXT_STATUSES[app.status];
                return (
                  <Fragment key={app.id}>
                    <tr className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{app.student.name}</p>
                        <p className="text-xs text-gray-500">{app.student.enrollmentNo} · {app.student.branch}</p>
                        <p className="text-xs text-gray-400">CGPA: {app.student.cgpa ?? "—"} · Backlogs: {app.student.activeBacklogs ?? "—"}</p>
                        {app.student.user && <p className="text-xs text-gray-400">{app.student.user.email}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{app.drive.company.name}</p>
                        <p className="text-xs text-gray-500">{app.drive.jobRole}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                        {app.adminNote && <p className="mt-1 text-xs text-gray-500 italic">{app.adminNote}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {new Date(app.appliedAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          {nextStatuses.map((s) => (
                            <button
                              key={s}
                              onClick={() => updateStatus(app, s)}
                              disabled={busyId === app.id}
                              className={`rounded px-2 py-1 text-xs font-medium ${
                                s === "SELECTED" ? "bg-green-600 text-white hover:bg-green-700" :
                                s === "REJECTED" ? "bg-red-600 text-white hover:bg-red-700" :
                                "border border-blue-300 text-blue-700 hover:bg-blue-50"
                              } disabled:opacity-50`}
                            >
                              → {s.replace("_", " ")}
                            </button>
                          ))}
                          <button onClick={() => setExpandedId(expandedId === app.id ? null : app.id)} className="rounded border px-2 py-1 text-xs hover:bg-gray-50">
                            {expandedId === app.id ? "▲ Hide" : "▼ Details"}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedId === app.id && (
                      <tr key={`${app.id}-expanded`}>
                        <td colSpan={5} className="bg-gray-50 px-4 py-3">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <p className="font-medium text-xs text-gray-500 uppercase mb-1">Add Note & Update Status</p>
                              <textarea
                                value={notes[app.id] ?? app.adminNote ?? ""}
                                onChange={(e) => setNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                                rows={2}
                                className="w-full rounded border p-2 text-sm"
                                placeholder="Add a note..."
                              />
                              <div className="mt-2 flex flex-wrap gap-2">
                                {nextStatuses.map((s) => (
                                  <button key={s} onClick={() => updateStatus(app, s)} disabled={busyId === app.id} className="rounded border px-3 py-1 text-xs font-medium hover:bg-gray-100 disabled:opacity-50">
                                    Mark {s.replace("_", " ")}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="font-medium text-xs text-gray-500 uppercase mb-1">History</p>
                              <ul className="space-y-1 text-xs">
                                {app.history.map((h) => (
                                  <li key={h.id} className="flex gap-2">
                                    <Badge tone={STATUS_BADGE[h.status as ApplicationStatus]?.tone ?? "gray"}>{h.status}</Badge>
                                    <span className="text-gray-500">{new Date(h.createdAt).toLocaleString("en-IN")}</span>
                                    {h.note && <span className="text-gray-600 italic">{h.note}</span>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
