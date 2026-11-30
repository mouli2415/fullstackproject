"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Task = {
  id: number;
  driveId: number | null;
  title: string;
  description: string | null;
  dueDate: string | null;
  isCustom: boolean;
  status: string;
  completedAt: string | null;
  drive: { jobRole: string; company: { name: string } } | null;
};

export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");

  // Custom task creation form
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/tasks");
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Could not load tasks");
          return;
        }
        setTasks(data);
      } catch {
        setError("Could not reach the server");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function toggleTask(task: Task) {
    setError("");
    setMessage("");
    setTogglingId(task.id);
    try {
      const response = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, status: task.status === "done" ? "pending" : "done" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setTasks((prev) => prev.map((t) => (t.id === data.id ? { ...t, ...data } : t)));
    } catch {
      setError("Could not reach the server");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!newTitle.trim()) {
      setError("Task title is required");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isCustom: true,
          title: newTitle.trim(),
          description: newDesc.trim() || null,
          dueDate: newDueDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create task");
        return;
      }
      setTasks((prev) => [data, ...prev]);
      setNewTitle("");
      setNewDesc("");
      setNewDueDate("");
      setShowForm(false);
      setMessage("Custom task added.");
    } catch {
      setError("Could not reach the server");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setError("");
    setMessage("");
    setDeletingId(task.id);
    try {
      const res = await fetch(`/api/tasks?taskId=${task.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not delete task");
        return;
      }
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setMessage("Task deleted.");
    } catch {
      setError("Could not reach the server");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;

  const filteredTasks = tasks.filter((t) => (filter === "all" ? true : t.status === filter));
  // Group by driveId (0 for custom tasks without driveId)
  const groups = new Map<number, Task[]>();
  for (const t of filteredTasks) {
    const key = t.driveId ?? 0;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Preparation Planner</h1>
        <div className="flex flex-wrap items-center gap-2">
          {tasks.length > 0 && (
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as "all" | "pending" | "done")}
              className="rounded border bg-white px-3 py-1.5 text-sm"
            >
              <option value="all">All tasks ({tasks.length})</option>
              <option value="pending">Pending ({tasks.filter((t) => t.status === "pending").length})</option>
              <option value="done">Completed ({tasks.filter((t) => t.status === "done").length})</option>
            </select>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {showForm ? "Cancel" : "+ Add Custom Task"}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-4 rounded-lg border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3">New Custom Task</h2>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-sm text-gray-600">Task Title *</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Solve 15 dynamic programming problems"
                className="mt-1 w-full rounded border p-2 text-sm"
                required
                maxLength={200}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-gray-600">Notes / Description (optional)</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional details..."
                  className="mt-1 w-full rounded border p-2 text-sm"
                  maxLength={500}
                />
              </div>
              <div>
                <label className="text-sm text-gray-600">Due Date (optional)</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="mt-1 w-full rounded border p-2 text-sm"
                />
              </div>
            </div>
            <div>
              <button
                type="submit"
                disabled={creating}
                className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? "Adding..." : "Save Task"}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-3 rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">
          {message}
        </p>
      )}

      {tasks.length === 0 ? (
        <p className="mt-4 text-gray-500">
          No tasks yet. Add a custom task above or open a company page and click Generate plan.{" "}
          <Link href="/student/companies" className="text-blue-600 hover:underline">Go to companies</Link>
        </p>
      ) : groups.size === 0 ? (
        <p className="mt-4 text-gray-500">No tasks match the selected filter.</p>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {Array.from(groups.entries()).map(([driveId, list]) => {
            const done = list.filter((t) => t.status === "done").length;
            const driveInfo = list[0].drive;
            return (
              <div key={driveId} className="rounded-lg border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {driveId === 0 || !driveInfo ? (
                    <span className="font-semibold text-gray-800">Personal / Custom Tasks</span>
                  ) : (
                    <Link href={`/student/companies/${driveId}`} className="font-semibold text-blue-600 hover:underline">
                      {driveInfo.company.name} — {driveInfo.jobRole}
                    </Link>
                  )}
                  <span className="text-sm text-gray-500">{done} of {list.length} done</span>
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  {list.map((t) => (
                    <li key={t.id} className="flex items-start justify-between gap-3 border-t pt-2 first:border-t-0 first:pt-0">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={t.status === "done"}
                          disabled={togglingId === t.id}
                          onChange={() => toggleTask(t)}
                          className="mt-1 h-4 w-4"
                        />
                        <div>
                          <span className={t.status === "done" ? "text-gray-400 line-through" : "text-gray-800"}>
                            {t.title}
                          </span>
                          {t.description && (
                            <p className="text-xs text-gray-500">{t.description}</p>
                          )}
                          {t.dueDate && (
                            <p className="text-xs text-gray-400">
                              Due: {new Date(t.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(t)}
                        disabled={deletingId === t.id}
                        className="text-xs text-red-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === t.id ? "..." : "Delete"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
