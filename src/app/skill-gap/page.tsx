"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";
import ReadinessBar from "@/app/components/ReadinessBar";
import { levelLabel } from "@/lib/levels";

type Student = { id: number; name: string };
type Drive = { id: number; jobRole: string; company: { name: string } };
type Row = {
  skillId: number;
  skillName: string;
  requiredLevel: number;
  latestScore: number | null;
  provenLevel: number | null;
  claimedLevel: number | null;
  status: "met" | "gap" | "unverified" | "no_evidence";
};
type Readiness = {
  score: number | null;
  band: "strong" | "developing" | "needs_work" | "insufficient";
  provenCount: number;
  totalCount: number;
  message: string;
};

const STATUS_STYLE: Record<Row["status"], { text: string; className: string }> = {
  met: { text: "Met", className: "bg-green-100 text-green-700" },
  gap: { text: "Needs improvement", className: "bg-red-100 text-red-700" },
  unverified: { text: "Unverified (claim only)", className: "bg-yellow-100 text-yellow-800" },
  no_evidence: { text: "Insufficient evidence", className: "bg-gray-100 text-gray-600" },
};

const BAND_TEXT: Record<Readiness["band"], string> = {
  strong: "Strong",
  developing: "Developing",
  needs_work: "Needs work",
  insufficient: "Insufficient evidence",
};

export default function SkillGapPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentId, setStudentId] = useState("");
  const [driveId, setDriveId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBasics() {
      try {
        const [s, d] = await Promise.all([fetch("/api/profile"), fetch("/api/drives")]);
        if (!s.ok || !d.ok) {
          throw new Error("Request failed");
        }
        setStudents(await s.json());
        setDrives(await d.json());
      } catch {
        setError("Could not load students and drives");
      } finally {
        setLoading(false);
      }
    }
    loadBasics();
  }, []);

  async function runCheck(sid: string, did: string) {
    setRows([]);
    setReadiness(null);
    setError("");
    if (sid === "" || did === "") {
      return;
    }
    setChecking(true);
    try {
      const response = await fetch(`/api/skill-gap?studentId=${sid}&driveId=${did}`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setRows(data.rows);
      setReadiness(data.readiness);
    } catch {
      setError("Could not reach the server");
    } finally {
      setChecking(false);
    }
  }

  function onStudentChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setStudentId(e.target.value);
    runCheck(e.target.value, driveId);
  }

  function onDriveChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setDriveId(e.target.value);
    runCheck(studentId, e.target.value);
  }

  const improveList = rows.filter((r) => r.status === "gap");

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Skill Gap Analysis" />
        <main className="p-8">
          <div className="max-w-md rounded-lg border bg-white p-6 shadow-sm">
            <label className="block text-sm text-gray-600">Student</label>
            <select
              value={studentId}
              onChange={onStudentChange}
              disabled={loading}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">{loading ? "Loading..." : "-- Choose a student --"}</option>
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
              disabled={loading}
              className="mt-1 w-full rounded border p-2"
            >
              <option value="">{loading ? "Loading..." : "-- Choose a drive --"}</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company.name} - {d.jobRole}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {checking && <p className="mt-4 text-gray-500">Analyzing...</p>}

          {!checking && !error && studentId !== "" && driveId !== "" && rows.length === 0 && (
            <p className="mt-4 text-gray-500">
              This drive has no skill requirements yet. Add some on the Requirements page.
            </p>
          )}

          {readiness && rows.length > 0 && (
            <div className="mt-8 max-w-3xl">
              {readiness.score !== null ? (
                <ReadinessBar score={readiness.score} />
              ) : (
                <div className="rounded-lg border bg-white p-6 shadow-sm">
                  <p className="text-sm text-gray-500">Overall Readiness</p>
                  <p className="mt-2 text-xl font-semibold text-gray-600">
                    Insufficient evidence
                  </p>
                </div>
              )}
              <p className="mt-2 text-sm text-gray-700">
                <span className="font-semibold">{BAND_TEXT[readiness.band]}.</span>{" "}
                {readiness.message}
              </p>
            </div>
          )}

          {rows.length > 0 && (
            <>
              <div className="mt-6 max-w-3xl overflow-hidden rounded-lg border bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-2">Skill</th>
                      <th className="px-4 py-2">Required</th>
                      <th className="px-4 py-2">Current (proven)</th>
                      <th className="px-4 py-2">Claimed</th>
                      <th className="px-4 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.skillId} className="border-t">
                        <td className="px-4 py-2 font-medium">{r.skillName}</td>
                        <td className="px-4 py-2">{levelLabel(r.requiredLevel)}</td>
                        <td className="px-4 py-2">
                          {r.provenLevel !== null
                            ? `${levelLabel(r.provenLevel)} (score ${r.latestScore})`
                            : "No assessment"}
                        </td>
                        <td className="px-4 py-2">
                          {r.claimedLevel !== null ? levelLabel(r.claimedLevel) : "-"}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs ${STATUS_STYLE[r.status].className}`}
                          >
                            {STATUS_STYLE[r.status].text}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 max-w-3xl rounded-lg border bg-white p-4 shadow-sm">
                <h2 className="font-semibold">Skills to improve</h2>
                {improveList.length === 0 ? (
                  <p className="mt-1 text-sm text-gray-500">
                    No proven gaps. Skills marked unverified or insufficient evidence still need an assessment.
                  </p>
                ) : (
                  <ul className="mt-2 list-disc pl-5 text-sm text-red-600">
                    {improveList.map((r) => (
                      <li key={r.skillId}>
                        {r.skillName}: need {levelLabel(r.requiredLevel)}, currently{" "}
                        {levelLabel(r.provenLevel ?? 1)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}