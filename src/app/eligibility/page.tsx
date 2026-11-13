"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

type Student = {
  id: number;
  name: string;
  cgpa: number;
  activeBacklogs: number;
};

type Result = {
  driveId: number;
  company: string;
  jobRole: string;
  eligible: boolean;
  reasons: string[];
};

export default function EligibilityPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStudents() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) {
          throw new Error("Request failed");
        }
        const data: Student[] = await response.json();
        setStudents(data);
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
    setSelectedId(id);
    setResults([]);
    setError("");

    if (id === "") {
      return;
    }

    setChecking(true);
    try {
      const response = await fetch(`/api/eligibility?studentId=${id}`);
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setResults(data.results);
    } catch {
      setError("Could not reach the server");
    } finally {
      setChecking(false);
    }
  }

  const selectedStudent = students.find((s) => String(s.id) === selectedId);
  const eligibleCount = results.filter((r) => r.eligible).length;

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Eligibility Check" />
        <main className="p-8">
          <div className="max-w-md rounded-lg border bg-white p-6 shadow-sm">
            <label className="block text-sm text-gray-600">Select student</label>
            <select
              value={selectedId}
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

            {selectedStudent && (
              <p className="mt-3 text-sm text-gray-600">
                CGPA: {selectedStudent.cgpa} | Active backlogs:{" "}
                {selectedStudent.activeBacklogs}
              </p>
            )}
          </div>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {checking && <p className="mt-4 text-gray-500">Checking...</p>}

          {!checking && !error && selectedId !== "" && results.length === 0 && (
            <p className="mt-4 text-gray-500">No drives available yet.</p>
          )}

          {results.length > 0 && (
            <>
              <h2 className="mt-8 mb-1 text-lg font-semibold">Results</h2>
              <p className="mb-4 text-sm text-gray-600">
                Eligible for {eligibleCount} of {results.length} drives
              </p>

              <div className="flex max-w-3xl flex-col gap-3">
                {results.map((r) => (
                  <div
                    key={r.driveId}
                    className="rounded-lg border bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{r.company}</p>
                        <p className="text-sm text-gray-500">{r.jobRole}</p>
                      </div>
                      <span
                        className={
                          r.eligible
                            ? "rounded-full bg-green-100 px-3 py-1 text-sm text-green-700"
                            : "rounded-full bg-red-100 px-3 py-1 text-sm text-red-700"
                        }
                      >
                        {r.eligible ? "Eligible" : "Not Eligible"}
                      </span>
                    </div>

                    {!r.eligible && (
                      <ul className="mt-3 list-disc pl-5 text-sm text-red-600">
                        {r.reasons.map((reason, index) => (
                          <li key={index}>{reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}