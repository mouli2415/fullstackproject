"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

type Student = { id: number; name: string };
type Drive = { id: number; jobRole: string; company: { name: string } };
type Task = {
  id: number;
  title: string;
  status: string;
  completedAt: string | null;
};

export default function PlannerPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [loadingBasics, setLoadingBasics] = useState(true);
  const [studentId, setStudentId] = useState("");
  const [driveId, setDriveId] = useState("");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBasics() {
      try {
        const [s, d] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/drives"),
        ]);
        if (!s.ok || !d.ok) {
          throw new Error("Request failed");
        }
        setStudents(await s.json());
        setDrives(await d.json());
      } catch {
        setError("Could not load students and drives");
      } finally {
        setLoadingBasics(false);
      }
    }
    loadBasics();
  }, []);

  async function loadTasks(sid: string, did: string) {
    setTasks([]);
    setError("");
    if (sid === "" || did === "") {
      return;
    }
    setLoadingTasks(true);
    try {
      const response = await fetch(`/api/tasks?studentId=${sid}&driveId=${did}`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setTasks(data);
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoadingTasks(false);
    }
  }

  function onStudentChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setStudentId(e.target.value);
    loadTasks(e.target.value, driveId);
  }

  function onDriveChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setDriveId(e.target.value);
    loadTasks(studentId, e.target.value);
  }

  async function generatePlan() {
    setError("");
    setGenerating(true);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(studentId),
          driveId: Number(driveId),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setTasks(data);
    } catch {
      setError("Could not reach the server");
    } finally {
      setGenerating(false);
    }
  }

  async function toggleTask(task: Task) {
    setError("");
    const newStatus = task.status === "done" ? "pending" : "done";
    try {
      const response = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, status: newStatus }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setTasks((prev) => prev.map((t) => (t.id === data.id ? data : t)));
    } catch {
      setError("Could not reach the server");
    }
  }

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const ready = studentId !== "" && driveId !== "";

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Preparation Planner" />
        <main className="p-8">
          <div className="max-w-md rounded-lg border bg-white p-6 shadow-sm">
            <label className="block text-sm text-gray-600">Student</label>
            <select
              value={studentId}
              onChange={onStudentChange}
              disabled={loadingBasics}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">
                {loadingBasics ? "Loading..." : "-- Choose a student --"}
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (id: {s.id})
                </option>
              ))}
            </select>

            <label className="mt-4 block text-sm text-gray-600">Drive</label>
            <select
              value={driveId}
              onChange={onDriveChange}
              disabled={loadingBasics}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">
                {loadingBasics ? "Loading..." : "-- Choose a drive --"}
              </option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company.name} - {d.jobRole}
                </option>
              ))}
            </select>

            <button
              onClick={generatePlan}
              disabled={!ready || generating}
              className="mt-6 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {generating ? "Generating..." : "Generate / refresh plan"}
            </button>
          </div>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {loadingTasks && <p className="mt-4 text-gray-500">Loading tasks...</p>}

          {ready && !loadingTasks && !error && tasks.length === 0 && (
            <p className="mt-4 max-w-md text-gray-500">
              No tasks yet. Click Generate plan. If every required skill is
              already met, no tasks will be created.
            </p>
          )}

          {tasks.length > 0 && (
            <div className="mt-8 max-w-2xl">
              <div className="rounded-lg border bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Preparation progress</p>
                <div className="mt-2 h-3 w-full rounded-full bg-gray-200">
                  <div
                    className="h-3 rounded-full bg-green-600"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-gray-600">
                  {doneCount} of {tasks.length} tasks done ({percent}%)
                </p>
              </div>

              <ul className="mt-4 flex flex-col gap-2">
                {tasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-3 rounded-lg border bg-white p-4 shadow-sm"
                  >
                    <input
                      type="checkbox"
                      checked={t.status === "done"}
                      onChange={() => toggleTask(t)}
                      className="h-4 w-4"
                    />
                    <div>
                      <p
                        className={
                          t.status === "done"
                            ? "text-gray-400 line-through"
                            : "text-gray-900"
                        }
                      >
                        {t.title}
                      </p>
                      {t.completedAt && (
                        <p className="text-xs text-gray-500">
                          Completed on{" "}
                          {new Date(t.completedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}