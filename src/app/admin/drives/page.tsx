"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";

type Company = {
  id: number; name: string; industry: string | null; location: string | null;
  website: string | null; description: string | null; hrContact: string | null;
  hrEmail: string | null; logoUrl: string | null; status: string;
  _count: { drives: number };
};

type Drive = {
  id: number; jobRole: string; status: string; ctcLpa: number | null;
  location: string | null; lastDate: string | null; minCgpa: number;
  maxActiveBacklogs: number; vacancies: number | null;
  eligibleBranches: string[]; eligibleGradYears: number[];
  details: string | null; jobType: string | null; workMode: string | null;
  openDate: string | null; driveDate: string | null;
  minTenthPercent: number | null; minTwelfthPercent: number | null;
  company: { id: number; name: string };
  _count: { applications: number };
};

const STATUS_OPTIONS = ["PENDING", "APPROVED", "REJECTED", "DRAFT", "UPCOMING", "ACTIVE", "CLOSED", "COMPLETED"];
const STATUS_COLOR: Record<string, "green" | "yellow" | "blue" | "gray" | "red"> = {
  APPROVED: "green", ACTIVE: "green", PENDING: "yellow", UPCOMING: "yellow", REJECTED: "red", DRAFT: "red", CLOSED: "gray", COMPLETED: "blue",
};
const BRANCHES = ["CSE", "IT", "ECE", "EEE", "ME", "Civil", "Chemical", "Biotech"];

function DriveForm({
  companies, initial, onSave, onCancel,
}: {
  companies: Company[];
  initial?: Drive | null;
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const [companyId, setCompanyId] = useState(initial?.company.id ? String(initial.company.id) : "");
  const [jobRole, setJobRole] = useState(initial?.jobRole ?? "");
  const [jobType, setJobType] = useState(initial?.jobType ?? "Full-time");
  const [workMode, setWorkMode] = useState(initial?.workMode ?? "On-site");
  const [ctc, setCtc] = useState(initial?.ctcLpa ? String(initial.ctcLpa) : "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [lastDate, setLastDate] = useState(initial?.lastDate ? initial.lastDate.slice(0, 10) : "");
  const [openDate, setOpenDate] = useState(initial?.openDate ? initial.openDate.slice(0, 10) : "");
  const [driveDate, setDriveDate] = useState(initial?.driveDate ? initial.driveDate.slice(0, 10) : "");
  const [minCgpa, setMinCgpa] = useState(initial?.minCgpa ? String(initial.minCgpa) : "");
  const [maxBacklogs, setMaxBacklogs] = useState(initial?.maxActiveBacklogs !== undefined ? String(initial.maxActiveBacklogs) : "");
  const [minTenth, setMinTenth] = useState(initial?.minTenthPercent ? String(initial.minTenthPercent) : "");
  const [minTwelfth, setMinTwelfth] = useState(initial?.minTwelfthPercent ? String(initial.minTwelfthPercent) : "");
  const [vacancies, setVacancies] = useState(initial?.vacancies ? String(initial.vacancies) : "");
  const [details, setDetails] = useState(initial?.details ?? "");
  const [status, setStatus] = useState(initial?.status ?? "ACTIVE");
  const [selBranches, setSelBranches] = useState<string[]>(initial?.eligibleBranches ?? []);
  const [gradYears, setGradYears] = useState(initial?.eligibleGradYears?.join(", ") ?? "");

  function toggleBranch(b: string) {
    setSelBranches((prev) => prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const eligibleGradYears = gradYears
      .split(",").map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n));
    onSave({
      companyId: parseInt(companyId), jobRole, jobType, workMode,
      ctcLpa: ctc ? parseFloat(ctc) : null,
      location: location || null, lastDate: lastDate || null, openDate: openDate || null,
      driveDate: driveDate || null, minCgpa: parseFloat(minCgpa),
      maxActiveBacklogs: parseInt(maxBacklogs),
      minTenthPercent: minTenth ? parseFloat(minTenth) : null,
      minTwelfthPercent: minTwelfth ? parseFloat(minTwelfth) : null,
      vacancies: vacancies ? parseInt(vacancies) : null,
      details: details || null, status,
      eligibleBranches: selBranches, eligibleGradYears,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">Company *</label>
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} required className="mt-1 w-full rounded border p-2 text-sm">
            <option value="">Select company</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Job Role *</label>
          <input value={jobRole} onChange={(e) => setJobRole(e.target.value)} required className="mt-1 w-full rounded border p-2 text-sm" placeholder="Software Engineer" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Job Type</label>
          <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm">
            {["Full-time", "Internship", "Contract", "Part-time"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Work Mode</label>
          <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm">
            {["On-site", "Remote", "Hybrid"].map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Min CGPA *</label>
          <input type="number" step="0.1" min="0" max="10" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} required className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Max Active Backlogs *</label>
          <input type="number" min="0" max="60" value={maxBacklogs} onChange={(e) => setMaxBacklogs(e.target.value)} required className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Package (LPA)</label>
          <input type="number" step="0.1" min="0" value={ctc} onChange={(e) => setCtc(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" placeholder="e.g. 12.5" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" placeholder="Bangalore" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Min 10th %</label>
          <input type="number" step="0.1" min="0" max="100" value={minTenth} onChange={(e) => setMinTenth(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Min 12th %</label>
          <input type="number" step="0.1" min="0" max="100" value={minTwelfth} onChange={(e) => setMinTwelfth(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Vacancies</label>
          <input type="number" min="1" value={vacancies} onChange={(e) => setVacancies(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm">
            {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Application Opens</label>
          <input type="date" value={openDate} onChange={(e) => setOpenDate(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Application Deadline</label>
          <input type="date" value={lastDate} onChange={(e) => setLastDate(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Drive Date</label>
          <input type="date" value={driveDate} onChange={(e) => setDriveDate(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Graduation Years (comma-separated)</label>
          <input value={gradYears} onChange={(e) => setGradYears(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" placeholder="2025, 2026" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Eligible Branches</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {BRANCHES.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-1 text-sm">
              <input type="checkbox" checked={selBranches.includes(b)} onChange={() => toggleBranch(b)} className="rounded" />
              {b}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Job Description</label>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className="mt-1 w-full rounded border p-2 text-sm" placeholder="Describe the role, responsibilities, and requirements..." />
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="rounded border px-4 py-2 text-sm hover:bg-gray-50">Cancel</button>
        <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          {initial ? "Update Drive" : "Create Drive"}
        </button>
      </div>
    </form>
  );
}

export default function AdminDrivesPage() {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingDrive, setEditingDrive] = useState<Drive | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [dRes, cRes] = await Promise.all([fetch("/api/drives"), fetch("/api/companies")]);
      if (!dRes.ok || !cRes.ok) throw new Error("failed");
      setDrives(await dRes.json());
      setCompanies(await cRes.json());
      setLoadError("");
    } catch { setLoadError("Could not load data"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    Promise.all([fetch("/api/drives"), fetch("/api/companies")])
      .then(async ([dRes, cRes]) => {
        if (!dRes.ok || !cRes.ok) throw new Error("failed");
        setDrives(await dRes.json());
        setCompanies(await cRes.json());
        setLoadError("");
      })
      .catch(() => setLoadError("Could not load data"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(data: Record<string, unknown>) {
    setError(""); setMessage(""); setBusy(true);
    try {
      const isEdit = !!editingDrive;
      const body = isEdit ? { ...data, driveId: editingDrive!.id } : data;
      const res = await fetch("/api/drives", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      if (!res.ok) { setError(result.error ?? "Failed"); return; }
      setMessage(isEdit ? "Drive updated!" : "Drive created!");
      setShowForm(false); setEditingDrive(null);
      await load();
    } catch { setError("Could not save drive"); }
    finally { setBusy(false); }
  }

  async function updateStatus(driveId: number, status: string) {
    setError(""); setBusy(true);
    try {
      const res = await fetch("/api/drives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveId, status }),
      });
      if (!res.ok) { const r = await res.json(); setError(r.error ?? "Failed"); return; }
      await load();
    } catch { setError("Could not update status"); }
    finally { setBusy(false); }
  }

  async function deleteDrive(driveId: number) {
    if (!confirm("Delete this drive? This cannot be undone.")) return;
    setError(""); setBusy(true);
    try {
      const res = await fetch(`/api/drives?driveId=${driveId}`, { method: "DELETE" });
      if (!res.ok) { const r = await res.json(); setError(r.error ?? "Failed"); return; }
      setMessage("Drive deleted.");
      await load();
    } catch { setError("Could not delete drive"); }
    finally { setBusy(false); setDeletingId(null); }
  }

  const filtered = drives.filter((d) => {
    if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return d.jobRole.toLowerCase().includes(q) || d.company.name.toLowerCase().includes(q) || (d.location ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Recruitment Drives</h1>
          <p className="mt-1 text-sm text-gray-500">{drives.length} total drives</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingDrive(null); }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          + New Drive
        </button>
      </div>

      {message && <p className="mb-4 rounded border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loadError && <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{loadError}</p>}

      {(showForm || editingDrive) && (
        <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">{editingDrive ? "Edit Drive" : "Create New Drive"}</h2>
          <DriveForm companies={companies} initial={editingDrive} onSave={handleSave} onCancel={() => { setShowForm(false); setEditingDrive(null); }} />
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search drives..." className="rounded border bg-white px-3 py-1.5 text-sm" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm">
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-500">No drives found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Company / Role</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Apps</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{d.company.name}</p>
                    <p className="text-gray-500">{d.jobRole}</p>
                    {d.ctcLpa && <p className="text-xs text-green-600">₹{d.ctcLpa} LPA</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-600">Min CGPA: {d.minCgpa}</p>
                    <p className="text-gray-600">Backlogs: ≤{d.maxActiveBacklogs}</p>
                    {d.location && <p className="text-xs text-gray-400">{d.location}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_COLOR[d.status] ?? "gray"}>{d.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{d._count.applications}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {d.lastDate ? new Date(d.lastDate).toLocaleDateString("en-IN") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <button onClick={() => { setEditingDrive(d); setShowForm(false); }} className="rounded border px-2 py-1 text-xs hover:bg-gray-100">Edit</button>
                      {d.status === "PENDING" && (
                        <>
                          <button onClick={() => updateStatus(d.id, "APPROVED")} disabled={busy} className="rounded border border-green-300 bg-green-50 px-2 py-1 text-xs text-green-700 hover:bg-green-100 disabled:opacity-50">Approve</button>
                          <button onClick={() => updateStatus(d.id, "REJECTED")} disabled={busy} className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 hover:bg-red-100 disabled:opacity-50">Reject</button>
                        </>
                      )}
                      {d.status !== "ACTIVE" && d.status !== "APPROVED" && d.status !== "PENDING" && (
                        <button onClick={() => updateStatus(d.id, "APPROVED")} disabled={busy} className="rounded border border-green-300 px-2 py-1 text-xs text-green-700 hover:bg-green-50 disabled:opacity-50">Approve</button>
                      )}
                      {(d.status === "ACTIVE" || d.status === "APPROVED") && (
                        <button onClick={() => updateStatus(d.id, "CLOSED")} disabled={busy} className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50 disabled:opacity-50">Close</button>
                      )}
                      {d._count.applications === 0 && (
                        <button onClick={() => deleteDrive(d.id)} disabled={busy} className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50">Delete</button>
                      )}
                    </div>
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
