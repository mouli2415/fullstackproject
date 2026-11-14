"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";
import { levelLabel, scoreToLevel } from "@/lib/levels";

type Student = { id: number; name: string };
type SkillProgress = {
  skillId: number;
  skillName: string;
  attempts: { score: number; takenAt: string }[];
  firstScore: number;
  latestScore: number;
  change: number | null;
};
type Progress = {
  skills: SkillProgress[];
  tasks: { done: number; total: number };
};

export default function ProgressPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [studentId, setStudentId] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStudents() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) {
          throw new Error("Request failed");
        }
        setStudents(await response.json());
      } catch {
        setError("Could not load students");
      } finally {
        setLoadingStudents(false);
      }
    }
    loadStudents();
  }, []);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const id = e.target.value;
    setStudentId(id);
    setProgress(null);
    setError("");
    if (id === "") {
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/progress?studentId=${id}`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setProgress(data);
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="My Progress" />
        <main className="p-8">
          <div className="max-w-md rounded-lg border bg-white p-6 shadow-sm">
            <label className="block text-sm text-gray-600">Student</label>
            <select
              value={studentId}
              onChange={handleChange}
              disabled={loadingStudents}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">
                {loadingStudents ? "Loading..." : "-- Choose a student --"}
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (id: {s.id})
                </option>
              ))}
            </select>
          </div>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {loading && <p className="mt-4 text-gray-500">Loading...</p>}

          {progress && (
            <div className="mt-8 max-w-3xl">
              <div className="rounded-lg border bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Preparation tasks completed</p>
                <p className="mt-1 text-2xl font-bold">
                  {progress.tasks.done} of {progress.tasks.total}
                </p>
              </div>

              <h2 className="mt-8 mb-3 text-lg font-semibold">
                Assessment history by skill
              </h2>

              {progress.skills.length === 0 ? (
                <p className="text-gray-500">
                  No assessments yet. Add scores on the Skills and Evidence page.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {progress.skills.map((s) => (
                    <div
                      key={s.skillId}
                      className="rounded-lg border bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{s.skillName}</p>
                        {s.change === null ? (
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                            Only one attempt
                          </span>
                        ) : s.change > 0 ? (
                          <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-700">
                            Improved +{s.change}
                          </span>
                        ) : s.change < 0 ? (
                          <span className="rounded-full bg-red-100 px-3 py-1 text-xs text-red-700">
                            Dropped {s.change}
                          </span>
                        ) : (
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                            No change
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm text-gray-600">
                        Scores over time:{" "}
                        {s.attempts.map((a) => a.score).join(" → ")}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        Current level: {levelLabel(scoreToLevel(s.latestScore))}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}