"use client";

import { useEffect, useState } from "react";

type RecruiterRow = {
  id: number;
  name: string;
  designation: string | null;
  phone: string | null;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  user: { id: number; email: string; isActive: boolean; approvalStatus: string };
  company: { id: number; name: string; industry: string | null };
};

type FacultyRow = {
  id: number;
  name: string;
  department: string;
  designation: string | null;
  employeeId: string | null;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  user: { id: number; email: string; isActive: boolean; approvalStatus: string };
  _count: { assignments: number };
};

type AssignmentRow = {
  id: number;
  notes: string | null;
  faculty: { id: number; name: string; department: string };
  student: { id: number; name: string; branch: string | null; enrollmentNo: string | null };
};

const APPROVAL_BADGE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

export default function AdminApprovalsPage() {
  const [recruiters, setRecruiters] = useState<RecruiterRow[]>([]);
  const [faculty, setFaculty] = useState<FacultyRow[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [approvedFaculty, setApprovedFaculty] = useState<{ id: number; name: string; department: string }[]>([]);
  const [students, setStudents] = useState<{ id: number; name: string; branch: string | null; enrollmentNo: string | null }[]>([]);

  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");

  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAll() {
    try {
      const [uRes, aRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/faculty-assignments"),
      ]);
      const [uData, aData] = await Promise.all([uRes.json(), aRes.json()]);
      if (!uRes.ok) throw new Error(uData.error || "Could not load accounts");
      if (!aRes.ok) throw new Error(aData.error || "Could not load assignments");

      setRecruiters(uData.recruiters || []);
      setFaculty(uData.faculty || []);
      setAssignments(aData.assignments || []);
      setApprovedFaculty(aData.faculty || []);
      setStudents(aData.students || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([fetch("/api/admin/users"), fetch("/api/admin/faculty-assignments")])
      .then(async ([uRes, aRes]) => {
        const [uData, aData] = await Promise.all([uRes.json(), aRes.json()]);
        if (!uRes.ok) throw new Error(uData.error || "Could not load accounts");
        if (!aRes.ok) throw new Error(aData.error || "Could not load assignments");
        setRecruiters(uData.recruiters || []);
        setFaculty(uData.faculty || []);
        setAssignments(aData.assignments || []);
        setApprovedFaculty(aData.faculty || []);
        setStudents(aData.students || []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  async function handleApproval(userId: number, action: "APPROVE" | "REJECT") {
    setError("");
    setMessage("");
    let reason = "";
    if (action === "REJECT") {
      reason = prompt("Reason for rejection (optional):") || "";
    }
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update approval status");
      return;
    }
    setMessage(`Account ${action === "APPROVE" ? "approved" : "rejected"} successfully.`);
    await loadAll();
  }

  async function toggleActive(userId: number, isActive: boolean) {
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update account status");
      return;
    }
    setMessage(`Account ${isActive ? "activated" : "deactivated"}.`);
    await loadAll();
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/faculty-assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        facultyId: Number(selectedFacultyId),
        studentId: Number(selectedStudentId),
        notes: assignmentNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not assign student");
      return;
    }
    setSelectedStudentId("");
    setAssignmentNotes("");
    setMessage("Student assigned to faculty member.");
    await loadAll();
  }

  async function removeAssignment(id: number) {
    setError("");
    setMessage("");
    const res = await fetch(`/api/admin/faculty-assignments?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not remove assignment");
      return;
    }
    setMessage("Assignment removed.");
    await loadAll();
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/create-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create admin account");
      return;
    }
    setAdminEmail("");
    setAdminPassword("");
    setMessage(`Admin account created for ${data.email}.`);
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Account Approvals &amp; Faculty Assignments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review Recruiter and Faculty registrations, assign students to Faculty mentors, and manage Admin access.
        </p>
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
        <p className="text-sm text-slate-500">Loading accounts...</p>
      ) : (
        <>
          {/* Recruiters */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Recruiter Accounts</h2>
            {recruiters.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No recruiter registrations yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Recruiter</th>
                      <th className="px-3 py-2.5">Company</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recruiters.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">{r.name}</p>
                          <p className="text-xs text-slate-500">{r.user.email}</p>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">
                          {r.company.name} {r.company.industry ? `(${r.company.industry})` : ""}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded px-2 py-0.5 text-xs font-medium ${APPROVAL_BADGE[r.approvalStatus]}`}>
                            {r.approvalStatus}
                          </span>
                          {!r.user.isActive && (
                            <span className="ml-1.5 rounded bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {r.approvalStatus !== "APPROVED" && (
                              <button
                                type="button"
                                onClick={() => handleApproval(r.user.id, "APPROVE")}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            )}
                            {r.approvalStatus !== "REJECTED" && (
                              <button
                                type="button"
                                onClick={() => handleApproval(r.user.id, "REJECT")}
                                className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleActive(r.user.id, !r.user.isActive)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {r.user.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Faculty */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Faculty Accounts</h2>
            {faculty.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No faculty registrations yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Faculty</th>
                      <th className="px-3 py-2.5">Department / ID</th>
                      <th className="px-3 py-2.5">Assigned</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faculty.map((f) => (
                      <tr key={f.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">{f.name}</p>
                          <p className="text-xs text-slate-500">{f.user.email}</p>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">
                          {f.department} {f.employeeId ? `· ${f.employeeId}` : ""}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{f._count.assignments} students</td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded px-2 py-0.5 text-xs font-medium ${APPROVAL_BADGE[f.approvalStatus]}`}>
                            {f.approvalStatus}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {f.approvalStatus !== "APPROVED" && (
                              <button
                                type="button"
                                onClick={() => handleApproval(f.user.id, "APPROVE")}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            )}
                            {f.approvalStatus !== "REJECTED" && (
                              <button
                                type="button"
                                onClick={() => handleApproval(f.user.id, "REJECT")}
                                className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleActive(f.user.id, !f.user.isActive)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {f.user.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Faculty-Student Assignments */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Faculty–Student Assignments</h2>
            <form onSubmit={handleAssign} className="mt-4 grid gap-3 sm:grid-cols-4">
              <select
                value={selectedFacultyId}
                onChange={(e) => setSelectedFacultyId(e.target.value)}
                required
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select Approved Faculty...</option>
                {approvedFaculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.department})
                  </option>
                ))}
              </select>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                required
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select Student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.branch || "N/A"})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                Assign Student
              </button>
            </form>

            {assignments.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Faculty</th>
                      <th className="px-3 py-2">Student</th>
                      <th className="px-3 py-2">Notes</th>
                      <th className="px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignments.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {a.faculty.name} ({a.faculty.department})
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {a.student.name} ({a.student.branch || "N/A"})
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-500">{a.notes || "—"}</td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => removeAssignment(a.id)}
                            className="text-xs font-medium text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Authorized Admin Creation */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Create Additional Admin Account</h2>
            <p className="mt-1 text-xs text-slate-500">
              Only existing Placement Cell Admins can provision new Admin accounts.
            </p>
            <form onSubmit={handleCreateAdmin} className="mt-4 flex flex-wrap gap-3">
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="new.admin@placement.edu"
                required
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Password (min 8 chars)"
                minLength={8}
                required
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Create Admin
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
