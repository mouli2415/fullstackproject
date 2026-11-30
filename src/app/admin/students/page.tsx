"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";
import { levelLabel, scoreToLevel } from "@/lib/levels";

type StudentRow = {
  id: number; name: string; email: string | null; phone: string | null;
  branch: string | null; year: number | null; graduationYear: number | null;
  enrollmentNo: string | null; cgpa: number | null; tenthPercent: number | null;
  twelfthPercent: number | null; activeBacklogs: number | null;
  academicVerified: boolean; isActive: boolean; selected: boolean;
  resume: { fileName: string; size: number; updatedAt: string } | null;
  pendingProofs: number; assessmentCount: number; applicationCount: number;
  tasksTotal: number; tasksDone: number;
};
type Skill = { id: number; name: string };
type Proof = { id: number; level: number; type: string; title: string; issuer: string | null; link: string; status: string; reviewerNote: string | null; skill: { name: string } };
type Assessment = { id: number; score: number; takenAt: string; skill: { name: string } };

function StudentPanel({ student, skills, onChanged }: { student: StudentRow; skills: Skill[]; onChanged: () => void }) {
  const [cgpa, setCgpa] = useState(student.cgpa !== null ? String(student.cgpa) : "");
  const [backlogs, setBacklogs] = useState(student.activeBacklogs !== null ? String(student.activeBacklogs) : "");
  const [tenth, setTenth] = useState(student.tenthPercent !== null ? String(student.tenthPercent) : "");
  const [twelfth, setTwelfth] = useState(student.twelfthPercent !== null ? String(student.twelfthPercent) : "");
  const [skillId, setSkillId] = useState("");
  const [score, setScore] = useState("");
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const loadDetails = useCallback(async () => {
    if (loaded) return;
    try {
      const [p, a] = await Promise.all([
        fetch(`/api/proofs?studentId=${student.id}`),
        fetch(`/api/assessments?studentId=${student.id}`),
      ]);
      if (p.ok) setProofs(await p.json());
      if (a.ok) setAssessments(await a.json());
      setLoaded(true);
    } catch { /* ignore */ }
  }, [student.id, loaded]);

  useEffect(() => {
    if (loaded) return;
    Promise.all([
      fetch(`/api/proofs?studentId=${student.id}`),
      fetch(`/api/assessments?studentId=${student.id}`),
    ])
      .then(async ([p, a]) => {
        if (p.ok) setProofs(await p.json());
        if (a.ok) setAssessments(await a.json());
        setLoaded(true);
      })
      .catch(() => { /* ignore */ });
  }, [student.id, loaded]);

  async function verifyAcademics(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setMessage(""); setBusy(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, cgpa: parseFloat(cgpa), activeBacklogs: parseInt(backlogs), tenthPercent: tenth ? parseFloat(tenth) : null, twelfthPercent: twelfth ? parseFloat(twelfth) : null }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed"); return; }
      setMessage("Academic records verified!");
      onChanged();
    } catch { setError("Could not update"); }
    finally { setBusy(false); }
  }

  async function addAssessment(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, skillId: parseInt(skillId), score: parseInt(score) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed"); return; }
      setMessage("Assessment recorded!"); setScore("");
      setAssessments((prev) => [data, ...prev]);
    } catch { setError("Could not save assessment"); }
    finally { setBusy(false); }
  }

  async function reviewProof(proofId: number, status: "verified" | "rejected", note: string) {
    setError(""); setBusy(true);
    try {
      const res = await fetch(`/api/proofs/${proofId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note }),
      });
      if (!res.ok) { const r = await res.json(); setError(r.error ?? "Failed"); return; }
      setProofs((prev) => prev.map((p) => p.id === proofId ? { ...p, status, reviewerNote: note } : p));
      onChanged();
    } catch { setError("Could not review proof"); }
    finally { setBusy(false); }
  }

  async function toggleActive() {
    setError(""); setBusy(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, isActive: !student.isActive }),
      });
      if (!res.ok) { const r = await res.json(); setError(r.error ?? "Failed"); return; }
      onChanged();
    } catch { setError("Could not toggle status"); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-3 rounded-lg border bg-white p-5 shadow-sm">
      {message && <p className="mb-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Academic verification */}
        <div>
          <h3 className="font-semibold text-sm mb-3">Verify Academic Records</h3>
          <form onSubmit={verifyAcademics} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-gray-600">CGPA (0–10)</label>
                <input type="number" step="0.01" min="0" max="10" value={cgpa} onChange={(e) => setCgpa(e.target.value)} required className="mt-1 w-full rounded border p-1.5 text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-600">Active Backlogs</label>
                <input type="number" min="0" max="60" value={backlogs} onChange={(e) => setBacklogs(e.target.value)} required className="mt-1 w-full rounded border p-1.5 text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-600">10th %</label>
                <input type="number" step="0.1" min="0" max="100" value={tenth} onChange={(e) => setTenth(e.target.value)} className="mt-1 w-full rounded border p-1.5 text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-600">12th %</label>
                <input type="number" step="0.1" min="0" max="100" value={twelfth} onChange={(e) => setTwelfth(e.target.value)} className="mt-1 w-full rounded border p-1.5 text-sm" />
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              Verify & Save
            </button>
          </form>
          <div className="mt-3">
            <button onClick={toggleActive} disabled={busy} className={`w-full rounded border px-3 py-1.5 text-sm font-medium ${student.isActive ? "border-red-200 text-red-600 hover:bg-red-50" : "border-green-300 text-green-700 hover:bg-green-50"} disabled:opacity-50`}>
              {student.isActive ? "Deactivate Account" : "Activate Account"}
            </button>
          </div>
        </div>

        {/* Add assessment */}
        <div>
          <h3 className="font-semibold text-sm mb-3">Record Assessment Score</h3>
          <form onSubmit={addAssessment} className="space-y-2">
            <div>
              <label className="text-xs text-gray-600">Skill</label>
              <select value={skillId} onChange={(e) => setSkillId(e.target.value)} required className="mt-1 w-full rounded border p-1.5 text-sm">
                <option value="">Select skill</option>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600">Score (0–100)</label>
              <input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} required className="mt-1 w-full rounded border p-1.5 text-sm" />
            </div>
            <button type="submit" disabled={busy} className="w-full rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              Save Assessment
            </button>
          </form>
          <div className="mt-3 max-h-32 overflow-y-auto">
            {assessments.length > 0 && (
              <ul className="space-y-1 text-xs">
                {assessments.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex justify-between text-gray-600">
                    <span>{a.skill.name}</span>
                    <span>{a.score}/100 → Level {scoreToLevel(a.score)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Skill proofs */}
      {proofs.filter((p) => p.status === "pending").length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold text-sm mb-3">Pending Skill Proofs ({proofs.filter((p) => p.status === "pending").length})</h3>
          <div className="space-y-2">
            {proofs.filter((p) => p.status === "pending").map((proof) => (
              <ProofRow key={proof.id} proof={proof} onReview={reviewProof} busy={busy} />
            ))}
          </div>
        </div>
      )}

      {/* Resume */}
      {student.resume && (
        <div className="mt-4 flex items-center gap-3 rounded border bg-gray-50 px-4 py-3 text-sm">
          <span>📄 {student.resume.fileName}</span>
          <span className="text-gray-400">({Math.round(student.resume.size / 1024)} KB)</span>
          <a href={`/api/resume?studentId=${student.id}&download=1`} className="ml-auto text-blue-600 hover:underline">Download</a>
        </div>
      )}
    </div>
  );
}

function ProofRow({ proof, onReview, busy }: { proof: Proof; onReview: (id: number, status: "verified" | "rejected", note: string) => void; busy: boolean }) {
  const [rejectNote, setRejectNote] = useState("");
  const [showReject, setShowReject] = useState(false);
  return (
    <div className="rounded border bg-gray-50 p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{proof.skill.name} – {proof.title}</p>
          <p className="text-xs text-gray-500">Level {levelLabel(proof.level)} · {proof.type}</p>
          {proof.issuer && <p className="text-xs text-gray-400">Issuer: {proof.issuer}</p>}
          <a href={proof.link} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">{proof.link}</a>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onReview(proof.id, "verified", "")} disabled={busy} className="rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700 disabled:opacity-50">Verify</button>
          <button onClick={() => setShowReject(!showReject)} disabled={busy} className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50">Reject</button>
        </div>
      </div>
      {showReject && (
        <div className="mt-2 flex gap-2">
          <input value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Reason for rejection..." className="flex-1 rounded border p-1.5 text-xs" />
          <button onClick={() => { onReview(proof.id, "rejected", rejectNote); setShowReject(false); }} disabled={busy || !rejectNote} className="rounded bg-red-600 px-2 py-1 text-xs text-white disabled:opacity-50">Confirm</button>
        </div>
      )}
    </div>
  );
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [sRes, skRes] = await Promise.all([fetch("/api/admin/students"), fetch("/api/skills")]);
      if (!sRes.ok || !skRes.ok) throw new Error("failed");
      setStudents(await sRes.json());
      setSkills(await skRes.json());
      setLoadError("");
    } catch { setLoadError("Could not load students"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    Promise.all([fetch("/api/admin/students"), fetch("/api/skills")])
      .then(async ([sRes, skRes]) => {
        if (!sRes.ok || !skRes.ok) throw new Error("failed");
        setStudents(await sRes.json());
        setSkills(await skRes.json());
        setLoadError("");
      })
      .catch(() => setLoadError("Could not load students"))
      .finally(() => setLoading(false));
  }, []);

  const branches = [...new Set(students.map((s) => s.branch).filter(Boolean))] as string[];

  const filtered = students.filter((s) => {
    if (branchFilter && s.branch !== branchFilter) return false;
    if (verifiedFilter === "VERIFIED" && !s.academicVerified) return false;
    if (verifiedFilter === "UNVERIFIED" && s.academicVerified) return false;
    if (verifiedFilter === "SELECTED" && !s.selected) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.enrollmentNo ?? "").toLowerCase().includes(q) ||
        (s.email ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="mt-1 text-sm text-gray-500">{students.length} registered students</p>
        </div>
      </div>

      {loadError && <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{loadError}</p>}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, enrollment, email..." className="rounded border bg-white px-3 py-1.5 text-sm" />
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm">
          <option value="">All Branches</option>
          {branches.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm">
          <option value="ALL">All Students</option>
          <option value="VERIFIED">Academics Verified</option>
          <option value="UNVERIFIED">Unverified</option>
          <option value="SELECTED">Selected</option>
        </select>
      </div>

      {/* Stats bar */}
      <div className="mb-4 flex flex-wrap gap-4 text-sm">
        <span className="text-gray-600">Showing: <strong>{filtered.length}</strong></span>
        <span className="text-gray-600">Verified: <strong>{students.filter((s) => s.academicVerified).length}</strong></span>
        <span className="text-gray-600">Selected: <strong>{students.filter((s) => s.selected).length}</strong></span>
        <span className="text-orange-600">Pending proofs: <strong>{students.reduce((n, s) => n + s.pendingProofs, 0)}</strong></span>
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-500">No students found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Academic</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Apps</th>
                <th className="px-4 py-3 text-right">Tasks</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((s) => (
                <>
                  <tr key={s.id} className={`hover:bg-gray-50 ${!s.isActive ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.enrollmentNo} · {s.branch} {s.year ? `Y${s.year}` : ""}</p>
                      <p className="text-xs text-gray-400">{s.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm">CGPA: <strong>{s.cgpa ?? "—"}</strong></p>
                      <p className="text-xs text-gray-500">Backlogs: {s.activeBacklogs ?? "—"}</p>
                      {s.tenthPercent && <p className="text-xs text-gray-400">10th: {s.tenthPercent}%</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge tone={s.academicVerified ? "green" : "yellow"}>
                          {s.academicVerified ? "Verified" : "Unverified"}
                        </Badge>
                        {s.selected && <Badge tone="green">Selected</Badge>}
                        {!s.isActive && <Badge tone="red">Inactive</Badge>}
                        {s.pendingProofs > 0 && <Badge tone="yellow">{s.pendingProofs} proof{s.pendingProofs > 1 ? "s" : ""} pending</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{s.applicationCount}</td>
                    <td className="px-4 py-3 text-right">{s.tasksDone}/{s.tasksTotal}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => setExpandedId(expandedId === s.id ? null : s.id)} className="rounded border px-3 py-1 text-xs hover:bg-gray-50">
                        {expandedId === s.id ? "▲ Close" : "▼ Manage"}
                      </button>
                    </td>
                  </tr>
                  {expandedId === s.id && (
                    <tr key={`${s.id}-panel`}>
                      <td colSpan={6} className="bg-gray-50 px-4 pb-4">
                        <StudentPanel student={s} skills={skills} onChanged={load} />
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
