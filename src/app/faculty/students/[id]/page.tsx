"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type StudentDetailResponse = {
  student: {
    id: number;
    name: string;
    enrollmentNo: string | null;
    branch: string | null;
    year: number | null;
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
    skills: { id: number; selfReportedLevel: number; skill: { id: number; name: string } }[];
    proofs: {
      id: number;
      type: string;
      title: string;
      issuer: string | null;
      link: string;
      status: string;
      skill: { name: string };
    }[];
    assessments: { id: number; score: number; takenAt: string; skill: { name: string } }[];
    tasks: {
      id: number;
      title: string;
      description: string | null;
      status: string;
      dueDate: string | null;
      skill: { name: string } | null;
      assignedByFaculty: { name: string } | null;
    }[];
    applications: {
      id: number;
      status: string;
      drive: { jobRole: string; company: { name: string } };
    }[];
    facultyFeedbacks: {
      id: number;
      category: string;
      message: string;
      recommendation: string | null;
      createdAt: string;
      faculty: { name: string; department: string };
    }[];
  };
  readiness: {
    score: number;
    band: string;
    averageAssessmentScore: number | null;
    verifiedProofsCount: number;
    weakSkills: string[];
    missingSkills: string[];
  };
  skillsList: { id: number; name: string }[];
};

export default function FacultyStudentDetailPage() {
  const params = useParams<{ id: string }>();
  const studentId = params.id;

  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Feedback form
  const [fbCategory, setFbCategory] = useState("readiness");
  const [fbMessage, setFbMessage] = useState("");
  const [fbRecommendation, setFbRecommendation] = useState("");
  const [sendingFb, setSendingFb] = useState(false);

  // Task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskSkillId, setTaskSkillId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [assigningTask, setAssigningTask] = useState(false);

  const loadDetail = useCallback(async () => {
    try {
      const res = await fetch(`/api/faculty/students/${studentId}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Could not load student details");
      setData(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetch(`/api/faculty/students/${studentId}`)
      .then(async (res) => {
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Could not load student details");
        setData(j);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [studentId]);

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSendingFb(true);
    try {
      const res = await fetch("/api/faculty/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(studentId),
          category: fbCategory,
          message: fbMessage,
          recommendation: fbRecommendation,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not submit feedback");
        return;
      }
      setFbMessage("");
      setFbRecommendation("");
      setNotice("Feedback and recommendations sent to student.");
      await loadDetail();
    } catch {
      setError("Could not reach server");
    } finally {
      setSendingFb(false);
    }
  }

  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setAssigningTask(true);
    try {
      const res = await fetch("/api/faculty/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(studentId),
          title: taskTitle,
          description: taskDesc,
          skillId: taskSkillId ? Number(taskSkillId) : null,
          dueDate: taskDueDate || null,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not assign task");
        return;
      }
      setTaskTitle("");
      setTaskDesc("");
      setTaskSkillId("");
      setTaskDueDate("");
      setNotice("Preparation task assigned to student.");
      await loadDetail();
    } catch {
      setError("Could not reach server");
    } finally {
      setAssigningTask(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading student record...</p>;
  if (error && !data) {
    return (
      <div className="space-y-3">
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
        <Link href="/faculty/students" className="text-sm text-blue-700 hover:underline">
          ← Back to Students
        </Link>
      </div>
    );
  }
  if (!data) return null;

  const { student, readiness, skillsList } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <Link href="/faculty/students" className="text-xs font-medium text-blue-700 hover:underline">
            ← Back to Student List
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{student.name}</h1>
          <p className="text-sm text-slate-600">
            {student.enrollmentNo || "No Enrollment ID"} · {student.branch || "N/A"} · Batch{" "}
            {student.graduationYear ?? "N/A"} · {student.user?.email}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-right">
          <p className="text-xs font-medium uppercase text-slate-500">Readiness Score</p>
          <p className="text-2xl font-bold text-blue-700">{readiness.score}%</p>
          <p className="text-xs capitalize text-slate-500">{readiness.band.replace("_", " ")}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">CGPA</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{student.cgpa?.toFixed(2) ?? "N/A"}</p>
          <p className="text-xs text-slate-500">
            {student.academicVerified ? "Verified" : "Unverified"} · Backlogs: {student.activeBacklogs ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Avg. Assessment</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {readiness.averageAssessmentScore !== null ? `${readiness.averageAssessmentScore}%` : "N/A"}
          </p>
          <p className="text-xs text-slate-500">{student.assessments.length} assessments</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Verified Proofs</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{readiness.verifiedProofsCount}</p>
          <p className="text-xs text-slate-500">{student.proofs.length} total submissions</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tasks Completed</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {student.tasks.filter((t) => t.status === "done").length} / {student.tasks.length}
          </p>
          <p className="text-xs text-slate-500">{student.applications.length} applications</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Skills &amp; Gap Diagnosis</h2>
          <div>
            <p className="text-xs font-medium text-slate-500">Weak Skills (Assessment &lt; 60% or Gap)</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {readiness.weakSkills.length === 0 ? (
                <span className="text-xs text-slate-400">None identified</span>
              ) : (
                readiness.weakSkills.map((sk) => (
                  <span key={sk} className="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                    {sk}
                  </span>
                ))
              )}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Missing / Unverified Required Skills</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {readiness.missingSkills.length === 0 ? (
                <span className="text-xs text-slate-400">None identified</span>
              ) : (
                readiness.missingSkills.map((sk) => (
                  <span key={sk} className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                    {sk}
                  </span>
                ))
              )}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Self-Reported Technical Skills</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {student.skills.length === 0 ? (
                <span className="text-xs text-slate-400">No skills added yet</span>
              ) : (
                student.skills.map((s) => (
                  <span key={s.id} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                    {s.skill.name} (L{s.selfReportedLevel})
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Projects, Certifications &amp; Assessments</h2>
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Assessments</p>
              {student.assessments.length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">No assessments recorded.</p>
              ) : (
                <div className="mt-1 flex flex-wrap gap-2">
                  {student.assessments.map((a) => (
                    <span key={a.id} className="rounded border border-slate-200 px-2.5 py-1 text-xs">
                      {a.skill.name}: <strong>{a.score}%</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Projects &amp; Certifications</p>
              {student.proofs.length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">No proofs submitted.</p>
              ) : (
                <ul className="mt-1 space-y-1.5 text-xs">
                  {student.proofs.map((p) => (
                    <li key={p.id} className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-1.5">
                      <span>
                        <strong>{p.title}</strong> ({p.type} · {p.skill.name})
                      </span>
                      <a href={p.link} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">
                        View ({p.status})
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submitTask} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Assign Preparation Task</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Task Title *</label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Solve 15 Dynamic Programming problems"
              required
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Target Skill</label>
              <select
                value={taskSkillId}
                onChange={(e) => setTaskSkillId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">General</option>
                {skillsList.map((sk) => (
                  <option key={sk.id} value={sk.id}>{sk.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Due Date</label>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Instructions</label>
            <textarea
              rows={2}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={assigningTask}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {assigningTask ? "Assigning..." : "Assign Task"}
          </button>
        </form>

        <form onSubmit={submitFeedback} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Provide Feedback &amp; Recommendations</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Category</label>
            <select
              value={fbCategory}
              onChange={(e) => setFbCategory(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="readiness">Placement Readiness</option>
              <option value="skill_gap">Skill Gap</option>
              <option value="project">Project / Resume</option>
              <option value="general">General Mentorship</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Feedback Message *</label>
            <textarea
              rows={2}
              value={fbMessage}
              onChange={(e) => setFbMessage(e.target.value)}
              placeholder="Observations on student progress..."
              required
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Recommended Activity</label>
            <input
              type="text"
              value={fbRecommendation}
              onChange={(e) => setFbRecommendation(e.target.value)}
              placeholder="e.g. Attend department mock interview on Friday"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={sendingFb}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {sendingFb ? "Sending..." : "Send Feedback"}
          </button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Preparation Tasks Monitor</h2>
          {student.tasks.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No preparation tasks yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {student.tasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between rounded border border-slate-200 px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.assignedByFaculty ? `Assigned by ${t.assignedByFaculty.name}` : "Self / Auto-planned"}
                      {t.skill ? ` · ${t.skill.name}` : ""}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      t.status === "done"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Faculty Feedback History</h2>
          {student.facultyFeedbacks.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No feedback recorded yet.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {student.facultyFeedbacks.map((fb) => (
                <div key={fb.id} className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{fb.faculty.name}</span>
                    <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-1 text-slate-800">{fb.message}</p>
                  {fb.recommendation && (
                    <p className="mt-1 text-xs font-medium text-blue-700">
                      Recommended: {fb.recommendation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
