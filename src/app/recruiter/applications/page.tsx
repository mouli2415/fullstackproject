"use client";

import { useEffect, useState } from "react";

type ApplicationItem = {
  id: number;
  status: string;
  adminNote: string | null;
  appliedAt: string;
  skillMatchPercent: number;
  eligibility: { status: string; eligible: boolean; reasons: string[] };
  readiness: { score: number | null; band: string; message: string };
  skillGapRows: {
    skillId: number;
    skillName: string;
    requiredLevel: number;
    provenLevel: number | null;
    claimedLevel: number | null;
    status: string;
  }[];
  drive: { id: number; jobRole: string; ctcLpa: number | null };
  student: {
    id: number;
    name: string;
    enrollmentNo: string | null;
    branch: string | null;
    graduationYear: number | null;
    cgpa: number | null;
    tenthPercent: number | null;
    twelfthPercent: number | null;
    activeBacklogs: number | null;
    academicVerified: boolean;
    phone: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    user: { email: string } | null;
    skills: { id: number; selfReportedLevel: number; skill: { name: string } }[];
    proofs: { id: number; type: string; title: string; link: string; status: string; skill: { name: string } }[];
    assessments: { id: number; score: number; skill: { name: string } }[];
  };
};

const STATUS_BADGE: Record<string, string> = {
  APPLIED: "bg-slate-100 text-slate-700",
  UNDER_REVIEW: "bg-blue-50 text-blue-700",
  SHORTLISTED: "bg-indigo-50 text-indigo-700",
  INTERVIEW: "bg-amber-50 text-amber-700",
  SELECTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

export default function RecruiterApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [driveFilter, setDriveFilter] = useState("ALL");
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadApplications() {
    try {
      const res = await fetch("/api/recruiter/applications");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load applications");
      setApplications(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/recruiter/applications")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load applications");
        setApplications(data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load applications"))
      .finally(() => setLoading(false));
  }, []);

  async function updateStatus(applicationId: number, status: string, customNote?: string) {
    setError("");
    setMessage("");
    setUpdatingId(applicationId);
    try {
      const res = await fetch("/api/recruiter/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status, note: customNote ?? "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update application");
        return;
      }
      setMessage(`Candidate status updated to ${status.replace("_", " ")}.`);
      setNote("");
      await loadApplications();
      if (selectedApp?.id === applicationId) {
        setSelectedApp(null);
      }
    } catch {
      setError("Could not reach the server");
    } finally {
      setUpdatingId(null);
    }
  }

  const driveOptions = Array.from(
    new Map(applications.map((a) => [a.drive.id, a.drive])).values()
  );

  const filtered = applications.filter((a) => {
    if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
    if (driveFilter !== "ALL" && String(a.drive.id) !== driveFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Candidate Applications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review applicants, verify eligibility and skill match, and shortlist or select candidates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={driveFilter}
            onChange={(e) => setDriveFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="ALL">All Drives</option>
            {driveOptions.map((d) => (
              <option key={d.id} value={d.id}>{d.jobRole}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="APPLIED">Applied</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="INTERVIEW">Interview</option>
            <option value="SELECTED">Selected</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading applications...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No applications match the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Drive Role</th>
                <th className="px-4 py-3">CGPA / Branch</th>
                <th className="px-4 py-3">Eligibility</th>
                <th className="px-4 py-3">Skill Match</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{app.student.name}</p>
                    <p className="text-xs text-slate-500">{app.student.user?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{app.drive.jobRole}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {app.student.cgpa?.toFixed(2) ?? "N/A"} · {app.student.branch ?? "N/A"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        app.eligibility.eligible
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {app.eligibility.eligible ? "Eligible" : "Not Eligible"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{app.skillMatchPercent}%</span>
                      {app.readiness.score !== null && (
                        <span className="text-xs text-slate-500">
                          (Readiness {app.readiness.score}%)
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[app.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {app.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApp(app);
                          setNote(app.adminNote || "");
                        }}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View Profile
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === app.id}
                        onClick={() => updateStatus(app.id, "SHORTLISTED")}
                        className="rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        Shortlist
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === app.id}
                        onClick={() => updateStatus(app.id, "SELECTED")}
                        className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        Select
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === app.id}
                        onClick={() => updateStatus(app.id, "REJECTED")}
                        className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedApp.student.name}</h2>
                <p className="text-sm text-slate-600">
                  {selectedApp.student.user?.email} · {selectedApp.student.enrollmentNo || "No Enrollment ID"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
              <div className="rounded bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Academic</p>
                <p className="mt-1 font-semibold">
                  CGPA: {selectedApp.student.cgpa?.toFixed(2) ?? "N/A"}
                </p>
                <p className="text-xs text-slate-600">
                  Branch: {selectedApp.student.branch ?? "N/A"} · Batch {selectedApp.student.graduationYear ?? "N/A"}
                </p>
                <p className="text-xs text-slate-600">
                  Backlogs: {selectedApp.student.activeBacklogs ?? 0}
                </p>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Skill Match</p>
                <p className="mt-1 text-lg font-bold text-blue-700">{selectedApp.skillMatchPercent}%</p>
                <p className="text-xs text-slate-600">
                  Readiness: {selectedApp.readiness.score !== null ? `${selectedApp.readiness.score}%` : "Insufficient"}
                </p>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Eligibility</p>
                <p className={`mt-1 font-semibold ${selectedApp.eligibility.eligible ? "text-emerald-700" : "text-red-700"}`}>
                  {selectedApp.eligibility.eligible ? "Eligible" : "Not Eligible"}
                </p>
                {selectedApp.eligibility.reasons[0] && (
                  <p className="text-xs text-red-600">{selectedApp.eligibility.reasons[0]}</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-900">Technical Skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedApp.student.skills.length === 0 ? (
                  <p className="text-xs text-slate-500">No skills listed.</p>
                ) : (
                  selectedApp.student.skills.map((sk) => (
                    <span key={sk.id} className="rounded bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">
                      {sk.skill.name} (Level {sk.selfReportedLevel})
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-900">Projects &amp; Certifications</h3>
              {selectedApp.student.proofs.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500">No projects or certifications submitted.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs">
                  {selectedApp.student.proofs.map((p) => (
                    <li key={p.id} className="flex items-center justify-between rounded border border-slate-200 px-3 py-2">
                      <div>
                        <span className="font-medium text-slate-800">{p.title}</span>{" "}
                        <span className="text-slate-500">({p.type} · {p.skill.name})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 capitalize text-slate-700">{p.status}</span>
                        <a href={p.link} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">
                          Link
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <label className="block text-xs font-medium text-slate-700">Recruiter Note</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional feedback or interview instructions..."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingId === selectedApp.id}
                    onClick={() => updateStatus(selectedApp.id, st, note)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark {st.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
