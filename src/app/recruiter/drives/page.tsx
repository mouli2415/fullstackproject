"use client";

import { useEffect, useState } from "react";

type Skill = { id: number; name: string };
type DriveRequirement = {
  id: number;
  skillId: number;
  requiredLevel: number;
  skill: Skill;
};
type Drive = {
  id: number;
  jobRole: string;
  jobType: string | null;
  workMode: string | null;
  minCgpa: number;
  maxActiveBacklogs: number;
  minTenthPercent: number | null;
  minTwelfthPercent: number | null;
  eligibleBranches: string[];
  eligibleGradYears: number[];
  details: string | null;
  ctcLpa: number | null;
  location: string | null;
  lastDate: string | null;
  driveDate: string | null;
  vacancies: number | null;
  status: string;
  rejectionReason?: string | null;
  requirements: DriveRequirement[];
  _count: { applications: number };
};

const DRIVE_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Pending Approval", cls: "bg-amber-50 text-amber-800 border border-amber-200" },
  APPROVED: { label: "Approved", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  ACTIVE: { label: "Approved", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  REJECTED: { label: "Rejected", cls: "bg-red-50 text-red-700 border border-red-200" },
  DRAFT: { label: "Draft", cls: "bg-slate-100 text-slate-700" },
  CLOSED: { label: "Closed", cls: "bg-slate-100 text-slate-600" },
  COMPLETED: { label: "Completed", cls: "bg-blue-50 text-blue-700" },
  UPCOMING: { label: "Upcoming", cls: "bg-blue-50 text-blue-700" },
};

const ALL_BRANCHES = ["CSE", "IT", "ECE", "EEE", "ME", "Civil"];
const ALL_GRAD_YEARS = [2025, 2026, 2027, 2028];
const LEVEL_LABELS: Record<number, string> = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

export default function RecruiterDrivesPage() {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [jobRole, setJobRole] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [workMode, setWorkMode] = useState("On-site");
  const [ctcLpa, setCtcLpa] = useState("");
  const [location, setLocation] = useState("");
  const [vacancies, setVacancies] = useState("");
  const [minCgpa, setMinCgpa] = useState("6.5");
  const [maxActiveBacklogs, setMaxActiveBacklogs] = useState("0");
  const [minTenthPercent, setMinTenthPercent] = useState("");
  const [minTwelfthPercent, setMinTwelfthPercent] = useState("");
  const [eligibleBranches, setEligibleBranches] = useState<string[]>(["CSE", "IT"]);
  const [eligibleGradYears, setEligibleGradYears] = useState<number[]>([2026]);
  const [lastDate, setLastDate] = useState("");
  const [driveDate, setDriveDate] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [details, setDetails] = useState("");
  const [reqSkills, setReqSkills] = useState<{ skillId: number; requiredLevel: number }[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("2");

  async function loadAll() {
    try {
      const [dRes, sRes] = await Promise.all([
        fetch("/api/recruiter/drives"),
        fetch("/api/skills"),
      ]);
      const [dData, sData] = await Promise.all([dRes.json(), sRes.json()]);
      if (!dRes.ok) throw new Error(dData.error || "Could not load drives");
      setDrives(dData);
      if (Array.isArray(sData)) setSkills(sData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([fetch("/api/recruiter/drives"), fetch("/api/skills")])
      .then(async ([dRes, sRes]) => {
        const [dData, sData] = await Promise.all([dRes.json(), sRes.json()]);
        if (!dRes.ok) throw new Error(dData.error || "Could not load drives");
        setDrives(dData);
        if (Array.isArray(sData)) setSkills(sData);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setEditingId(null);
    setJobRole("");
    setJobType("Full-time");
    setWorkMode("On-site");
    setCtcLpa("");
    setLocation("");
    setVacancies("");
    setMinCgpa("6.5");
    setMaxActiveBacklogs("0");
    setMinTenthPercent("");
    setMinTwelfthPercent("");
    setEligibleBranches(["CSE", "IT"]);
    setEligibleGradYears([2026]);
    setLastDate("");
    setDriveDate("");
    setStatus("ACTIVE");
    setDetails("");
    setReqSkills([]);
  }

  function startEdit(d: Drive) {
    setEditingId(d.id);
    setJobRole(d.jobRole);
    setJobType(d.jobType || "Full-time");
    setWorkMode(d.workMode || "On-site");
    setCtcLpa(d.ctcLpa != null ? String(d.ctcLpa) : "");
    setLocation(d.location || "");
    setVacancies(d.vacancies != null ? String(d.vacancies) : "");
    setMinCgpa(String(d.minCgpa));
    setMaxActiveBacklogs(String(d.maxActiveBacklogs));
    setMinTenthPercent(d.minTenthPercent != null ? String(d.minTenthPercent) : "");
    setMinTwelfthPercent(d.minTwelfthPercent != null ? String(d.minTwelfthPercent) : "");
    setEligibleBranches(d.eligibleBranches.length > 0 ? d.eligibleBranches : []);
    setEligibleGradYears(d.eligibleGradYears.length > 0 ? d.eligibleGradYears : []);
    setLastDate(d.lastDate ? d.lastDate.slice(0, 10) : "");
    setDriveDate(d.driveDate ? d.driveDate.slice(0, 10) : "");
    setStatus(d.status);
    setDetails(d.details || "");
    setReqSkills(d.requirements.map((r) => ({ skillId: r.skillId, requiredLevel: r.requiredLevel })));
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function addRequirement() {
    const sid = Number(selectedSkillId);
    const lvl = Number(selectedLevel);
    if (!sid || ![1, 2, 3].includes(lvl)) return;
    setReqSkills((prev) => {
      const filtered = prev.filter((r) => r.skillId !== sid);
      return [...filtered, { skillId: sid, requiredLevel: lvl }];
    });
    setSelectedSkillId("");
  }

  function toggleBranch(b: string) {
    setEligibleBranches((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  }

  function toggleGradYear(y: number) {
    setEligibleGradYears((prev) =>
      prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const payload = {
        ...(editingId ? { driveId: editingId } : {}),
        jobRole,
        jobType,
        workMode,
        ctcLpa: ctcLpa || null,
        location,
        vacancies: vacancies || null,
        minCgpa: Number(minCgpa),
        maxActiveBacklogs: Number(maxActiveBacklogs),
        minTenthPercent: minTenthPercent || null,
        minTwelfthPercent: minTwelfthPercent || null,
        eligibleBranches,
        eligibleGradYears,
        lastDate: lastDate || null,
        driveDate: driveDate || null,
        status,
        details,
        requirements: reqSkills,
      };

      const res = await fetch("/api/recruiter/drives", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save drive");
        return;
      }

      setMessage(editingId ? "Drive updated successfully." : "Placement drive created successfully.");
      resetForm();
      setShowForm(false);
      await loadAll();
    } catch {
      setError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  }

  async function togglePublish(d: Drive) {
    setError("");
    setMessage("");
    const nextStatus = d.status === "APPROVED" || d.status === "ACTIVE" ? "CLOSED" : "PENDING";
    const res = await fetch("/api/recruiter/drives", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ driveId: d.id, status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update status");
      return;
    }
    setMessage(
      nextStatus === "PENDING"
        ? `Drive "${d.jobRole}" submitted for Placement Cell approval.`
        : `Drive "${d.jobRole}" is now ${nextStatus}.`
    );
    await loadAll();
  }

  async function deleteDrive(d: Drive) {
    if (!confirm(`Delete drive "${d.jobRole}"?`)) return;
    setError("");
    setMessage("");
    const res = await fetch(`/api/recruiter/drives?driveId=${d.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete drive");
      return;
    }
    setMessage(`Drive "${d.jobRole}" deleted.`);
    await loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Placement Drive Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, publish, and set eligibility &amp; skill requirements for your company&apos;s drives.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          {showForm ? "Cancel" : "+ Create Placement Drive"}
        </button>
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

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingId ? "Edit Placement Drive" : "New Placement Drive"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Job Role *</label>
              <input
                type="text"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                required
                placeholder="e.g. Software Engineer"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Approval Status</label>
              <div className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {editingId
                  ? (DRIVE_STATUS_BADGE[status]?.label ?? status)
                  : "Pending Approval (Reviewed by Placement Cell)"}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Package (CTC in LPA)</label>
              <input
                type="number"
                step="0.1"
                value={ctcLpa}
                onChange={(e) => setCtcLpa(e.target.value)}
                placeholder="e.g. 12.5"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Job Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Intern + FTE">Intern + FTE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Hyderabad"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Vacancies</label>
              <input
                type="number"
                value={vacancies}
                onChange={(e) => setVacancies(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Deadline</label>
              <input
                type="date"
                value={lastDate}
                onChange={(e) => setLastDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Minimum CGPA *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Max Active Backlogs *</label>
              <input
                type="number"
                min="0"
                max="60"
                value={maxActiveBacklogs}
                onChange={(e) => setMaxActiveBacklogs(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Drive Date</label>
              <input
                type="date"
                value={driveDate}
                onChange={(e) => setDriveDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Min 10th %</label>
              <input
                type="number"
                step="0.1"
                value={minTenthPercent}
                onChange={(e) => setMinTenthPercent(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Min 12th %</label>
              <input
                type="number"
                step="0.1"
                value={minTwelfthPercent}
                onChange={(e) => setMinTwelfthPercent(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Eligible Branches</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALL_BRANCHES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBranch(b)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      eligibleBranches.includes(b)
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Eligible Graduation Years</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALL_GRAD_YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleGradYear(y)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      eligibleGradYears.includes(y)
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Job Description &amp; Eligibility Notes</label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Role responsibilities, selection rounds, and instructions..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Required Skills
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <select
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">Select skill...</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="1">Level 1 (Beginner)</option>
                <option value="2">Level 2 (Intermediate)</option>
                <option value="3">Level 3 (Advanced)</option>
              </select>
              <button
                type="button"
                onClick={addRequirement}
                className="rounded-md border border-blue-600 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
              >
                Add Skill
              </button>
            </div>
            {reqSkills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {reqSkills.map((r) => {
                  const sk = skills.find((s) => s.id === r.skillId);
                  return (
                    <span
                      key={r.skillId}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
                    >
                      {sk?.name || `Skill #${r.skillId}`} · {LEVEL_LABELS[r.requiredLevel]}
                      <button
                        type="button"
                        onClick={() =>
                          setReqSkills((prev) => prev.filter((x) => x.skillId !== r.skillId))
                        }
                        className="ml-1 text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : editingId ? "Update Drive" : "Create Drive"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading drives...</p>
      ) : drives.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No placement drives found for your company. Click &ldquo;Create Placement Drive&rdquo; to publish your first opening.
        </div>
      ) : (
        <div className="space-y-4">
          {drives.map((d) => {
            const st = DRIVE_STATUS_BADGE[d.status] ?? {
              label: d.status,
              cls: "bg-slate-100 text-slate-600",
            };
            const isApproved = d.status === "APPROVED" || d.status === "ACTIVE";
            return (
            <div key={d.id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-semibold text-slate-900">{d.jobRole}</h3>
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  {d.status === "REJECTED" && d.rejectionReason && (
                    <p className="mt-1.5 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700">
                      Rejection reason: {d.rejectionReason}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-600">
                    {d.ctcLpa ? `${d.ctcLpa} LPA` : "CTC not specified"} · {d.jobType} · {d.workMode}
                    {d.location ? ` · ${d.location}` : ""} · Min CGPA {d.minCgpa} · Max Backlogs {d.maxActiveBacklogs}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Branches: {d.eligibleBranches.length > 0 ? d.eligibleBranches.join(", ") : "All"} ·
                    Grad Years: {d.eligibleGradYears.length > 0 ? d.eligibleGradYears.join(", ") : "All"} ·
                    Deadline: {d.lastDate ? new Date(d.lastDate).toLocaleDateString() : "Open"} ·
                    Applicants: {d._count.applications}
                  </p>
                  {d.requirements.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {d.requirements.map((r) => (
                        <span
                          key={r.id}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {r.skill.name} ({LEVEL_LABELS[r.requiredLevel]})
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(isApproved || d.status === "DRAFT") && (
                    <button
                      type="button"
                      onClick={() => togglePublish(d)}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isApproved ? "Close Drive" : "Submit for Approval"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(d)}
                    className="rounded-md border border-blue-600 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                  >
                    {d.status === "REJECTED" ? "Edit & Resubmit" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDrive(d)}
                    className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
