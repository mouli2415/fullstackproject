"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";
import { LEVELS, levelLabel, scoreToLevel } from "@/lib/levels";

type Student = { id: number; name: string };
type Skill = { id: number; name: string };
type SelfSkill = { id: number; selfReportedLevel: number; skill: { name: string } };
type Assessment = {
  id: number;
  score: number;
  takenAt: string;
  skill: { name: string };
};

export default function EvidencePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [studentId, setStudentId] = useState("");
  const [selfSkills, setSelfSkills] = useState<SelfSkill[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);

  const [selfSkillId, setSelfSkillId] = useState("");
  const [selfLevel, setSelfLevel] = useState("1");
  const [assessSkillId, setAssessSkillId] = useState("");
  const [score, setScore] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function loadBasics() {
      try {
        const [s, k] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/skills"),
        ]);
        if (!s.ok || !k.ok) {
          throw new Error("Request failed");
        }
        setStudents(await s.json());
        setSkills(await k.json());
      } catch {
        setLoadError("Could not load students and skills");
      } finally {
        setLoading(false);
      }
    }
    loadBasics();
  }, []);

  async function loadEvidence(id: string) {
    try {
      const [a, b] = await Promise.all([
        fetch(`/api/student-skills?studentId=${id}`),
        fetch(`/api/assessments?studentId=${id}`),
      ]);
      if (!a.ok || !b.ok) {
        throw new Error("Request failed");
      }
      setSelfSkills(await a.json());
      setAssessments(await b.json());
    } catch {
      setError("Could not load this student's evidence");
    }
  }

  async function handleStudentChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const id = e.target.value;
    setStudentId(id);
    setSelfSkills([]);
    setAssessments([]);
    setMessage("");
    setError("");
    if (id !== "") {
      await loadEvidence(id);
    }
  }

  async function submitSelf(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (selfSkillId === "") {
      setError("Please choose a skill");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/student-skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(studentId),
          skillId: Number(selfSkillId),
          selfReportedLevel: Number(selfLevel),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setMessage("Self-reported skill saved");
      await loadEvidence(studentId);
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  async function submitAssessment(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    const scoreNum = Number(score);
    if (assessSkillId === "") {
      setError("Please choose a skill for the assessment");
      return;
    }
    if (score.trim() === "" || !Number.isInteger(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      setError("Score must be a whole number between 0 and 100");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(studentId),
          skillId: Number(assessSkillId),
          score: scoreNum,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setMessage("Assessment result saved");
      setScore("");
      await loadEvidence(studentId);
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Skills and Evidence" />
        <main className="p-8">
          <div className="max-w-md rounded-lg border bg-white p-6 shadow-sm">
            <label className="block text-sm text-gray-600">Select student</label>
            <select
              value={studentId}
              onChange={handleStudentChange}
              disabled={loading}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">
                {loading ? "Loading..." : "-- Choose a student --"}
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (id: {s.id})
                </option>
              ))}
            </select>
          </div>

          {loadError && <p className="mt-4 text-red-600">{loadError}</p>}
          {error && <p className="mt-4 text-red-600">{error}</p>}
          {message && <p className="mt-4 text-green-700">{message}</p>}

          {studentId !== "" && (
            <div className="mt-6 grid max-w-4xl grid-cols-2 gap-6">
              <form
                onSubmit={submitSelf}
                className="rounded-lg border bg-white p-6 shadow-sm"
              >
                <h2 className="font-semibold">Self-reported skill</h2>
                <p className="mb-3 text-xs text-gray-500">
                  Student's own claim. No proof yet.
                </p>

                <label className="block text-sm text-gray-600">Skill</label>
                <select
                  value={selfSkillId}
                  onChange={(e) => setSelfSkillId(e.target.value)}
                  className="mt-1 w-full rounded border p-2"
                >
                  <option value="">-- Choose --</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <label className="mt-3 block text-sm text-gray-600">Level</label>
                <select
                  value={selfLevel}
                  onChange={(e) => setSelfLevel(e.target.value)}
                  className="mt-1 w-full rounded border p-2"
                >
                  {LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-4 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  Save claim
                </button>
              </form>

              <form
                onSubmit={submitAssessment}
                className="rounded-lg border bg-white p-6 shadow-sm"
              >
                <h2 className="font-semibold">Assessment result</h2>
                <p className="mb-3 text-xs text-gray-500">
                  Test score. This is evidence.
                </p>

                <label className="block text-sm text-gray-600">Skill</label>
                <select
                  value={assessSkillId}
                  onChange={(e) => setAssessSkillId(e.target.value)}
                  className="mt-1 w-full rounded border p-2"
                >
                  <option value="">-- Choose --</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <label className="mt-3 block text-sm text-gray-600">
                  Score (0-100)
                </label>
                <input
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  className="mt-1 w-full rounded border p-2"
                />

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-4 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  Save result
                </button>
              </form>
            </div>
          )}

          {studentId !== "" && (
            <div className="mt-8 grid max-w-4xl grid-cols-2 gap-6">
              <div>
                <h2 className="mb-2 font-semibold">Self-reported skills</h2>
                {selfSkills.length === 0 ? (
                  <p className="text-sm text-gray-500">None yet.</p>
                ) : (
                  <ul className="rounded-lg border bg-white text-sm shadow-sm">
                    {selfSkills.map((s) => (
                      <li key={s.id} className="flex justify-between border-b px-4 py-2 last:border-b-0">
                        <span>{s.skill.name}</span>
                        <span className="text-gray-600">
                          {levelLabel(s.selfReportedLevel)} (claimed)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="mb-2 font-semibold">Assessment results</h2>
                {assessments.length === 0 ? (
                  <p className="text-sm text-gray-500">None yet.</p>
                ) : (
                  <ul className="rounded-lg border bg-white text-sm shadow-sm">
                    {assessments.map((a) => (
                      <li key={a.id} className="flex justify-between border-b px-4 py-2 last:border-b-0">
                        <span>
                          {a.skill.name}: {a.score}/100
                        </span>
                        <span className="text-gray-600">
                          {levelLabel(scoreToLevel(a.score))} (proven)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}