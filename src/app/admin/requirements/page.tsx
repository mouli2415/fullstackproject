"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

const LEVELS = [
  { value: 1, label: "Beginner" },
  { value: 2, label: "Intermediate" },
  { value: 3, label: "Advanced" },
];

type Drive = { id: number; jobRole: string; company: { name: string } };
type Skill = { id: number; name: string };
type Requirement = {
  id: number;
  requiredLevel: number;
  skill: { name: string };
  drive: { id: number; jobRole: string; company: { name: string } };
};

export default function RequirementsPage() {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [driveId, setDriveId] = useState("");
  const [skillId, setSkillId] = useState("");
  const [level, setLevel] = useState("2");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [d, s, r] = await Promise.all([
        fetch("/api/drives"),
        fetch("/api/skills"),
        fetch("/api/requirements"),
      ]);
      if (!d.ok || !s.ok || !r.ok) {
        throw new Error("Request failed");
      }
      setDrives(await d.json());
      setSkills(await s.json());
      setRequirements(await r.json());
      setLoadError("");
    } catch {
      setLoadError("Could not load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (driveId === "" || skillId === "") {
      setError("Please choose a drive and a skill");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId: Number(driveId),
          skillId: Number(skillId),
          requiredLevel: Number(level),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setMessage(
        `Saved: ${data.drive.company.name} - ${data.drive.jobRole} needs ${data.skill.name}`
      );
      await loadAll();
    } catch {
      setError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  }

  function levelLabel(value: number) {
    return LEVELS.find((l) => l.value === value)?.label ?? String(value);
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Drive Requirements" />
        <main className="p-8">
          <form
            onSubmit={handleSubmit}
            className="max-w-md rounded-lg border bg-white p-6 shadow-sm"
          >
            <label className="block text-sm text-gray-600">Drive</label>
            <select
              value={driveId}
              onChange={(e) => setDriveId(e.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">-- Choose a drive --</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company.name} - {d.jobRole}
                </option>
              ))}
            </select>

            <label className="mt-4 block text-sm text-gray-600">Skill</label>
            <select
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">-- Choose a skill --</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <label className="mt-4 block text-sm text-gray-600">
              Required level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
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
              disabled={submitting}
              className="mt-6 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Requirement"}
            </button>
          </form>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {message && <p className="mt-4 text-green-700">{message}</p>}
          {loadError && <p className="mt-4 text-red-600">{loadError}</p>}

          <h2 className="mt-10 mb-4 text-lg font-semibold">
            All Requirements
          </h2>

          {!loading && !loadError && requirements.length === 0 && (
            <p className="text-gray-500">No requirements added yet.</p>
          )}

          {requirements.length > 0 && (
            <div className="max-w-3xl overflow-hidden rounded-lg border bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-2">Company</th>
                    <th className="px-4 py-2">Role</th>
                    <th className="px-4 py-2">Skill</th>
                    <th className="px-4 py-2">Required level</th>
                  </tr>
                </thead>
                <tbody>
                  {requirements.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="px-4 py-2">{r.drive.company.name}</td>
                      <td className="px-4 py-2">{r.drive.jobRole}</td>
                      <td className="px-4 py-2">{r.skill.name}</td>
                      <td className="px-4 py-2">{levelLabel(r.requiredLevel)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}