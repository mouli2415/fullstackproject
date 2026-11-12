"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

type Drive = {
  id: number;
  jobRole: string;
  minCgpa: number;
  maxActiveBacklogs: number;
  details: string | null;
  company: { id: number; name: string };
};

type FormErrors = {
  companyName?: string;
  jobRole?: string;
  minCgpa?: string;
  maxActiveBacklogs?: string;
};

export default function AdminDrivesPage() {
  const [companyName, setCompanyName] = useState("");
  const [jobRole, setJobRole] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [maxBacklogs, setMaxBacklogs] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [drives, setDrives] = useState<Drive[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const loadDrives = useCallback(async () => {
    try {
      const response = await fetch("/api/drives");
      if (!response.ok) {
        throw new Error("Request failed");
      }
      const data: Drive[] = await response.json();
      setDrives(data);
      setListError("");
    } catch {
      setListError("Could not load drives");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadDrives();
  }, [loadDrives]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const newErrors: FormErrors = {};

    if (companyName.trim() === "") {
      newErrors.companyName = "Company name is required";
    }
    if (jobRole.trim() === "") {
      newErrors.jobRole = "Job role is required";
    }

    const cgpaNum = Number(minCgpa);
    if (minCgpa.trim() === "" || isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      newErrors.minCgpa = "Minimum CGPA must be between 0 and 10";
    }

    const backlogsNum = Number(maxBacklogs);
    if (
      maxBacklogs.trim() === "" ||
      !Number.isInteger(backlogsNum) ||
      backlogsNum < 0 ||
      backlogsNum > 60
    ) {
      newErrors.maxActiveBacklogs =
        "Max backlogs must be a whole number between 0 and 60";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          jobRole: jobRole.trim(),
          minCgpa: cgpaNum,
          maxActiveBacklogs: backlogsNum,
          details: details.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.error || "Something went wrong");
        return;
      }

      setSuccessMessage(`Drive added: ${data.company.name} - ${data.jobRole}`);
      setCompanyName("");
      setJobRole("");
      setMinCgpa("");
      setMaxBacklogs("");
      setDetails("");
      await loadDrives();
    } catch {
      setServerError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Manage Drives" />
        <main className="p-8">
          <form
            onSubmit={handleSubmit}
            className="max-w-md rounded-lg border bg-white p-6 shadow-sm"
          >
            <label className="block text-sm text-gray-600">Company name</label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.companyName && (
              <p className="mt-1 text-sm text-red-600">{errors.companyName}</p>
            )}

            <label className="mt-4 block text-sm text-gray-600">Job role</label>
            <input
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.jobRole && (
              <p className="mt-1 text-sm text-red-600">{errors.jobRole}</p>
            )}

            <label className="mt-4 block text-sm text-gray-600">
              Minimum CGPA
            </label>
            <input
              value={minCgpa}
              onChange={(e) => setMinCgpa(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.minCgpa && (
              <p className="mt-1 text-sm text-red-600">{errors.minCgpa}</p>
            )}

            <label className="mt-4 block text-sm text-gray-600">
              Max active backlogs allowed
            </label>
            <input
              value={maxBacklogs}
              onChange={(e) => setMaxBacklogs(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.maxActiveBacklogs && (
              <p className="mt-1 text-sm text-red-600">
                {errors.maxActiveBacklogs}
              </p>
            )}

            <label className="mt-4 block text-sm text-gray-600">
              Details (optional)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1 w-full rounded border p-2"
              rows={3}
            />

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Add Drive"}
            </button>
          </form>

          {serverError && <p className="mt-4 text-red-600">{serverError}</p>}
          {successMessage && (
            <p className="mt-4 text-green-700">{successMessage}</p>
          )}

          <h2 className="mt-10 mb-4 text-lg font-semibold">All Drives</h2>

          {loadingList && <p className="text-gray-500">Loading...</p>}
          {listError && <p className="text-red-600">{listError}</p>}
          {!loadingList && !listError && drives.length === 0 && (
            <p className="text-gray-500">No drives added yet.</p>
          )}

          {drives.length > 0 && (
            <div className="max-w-3xl overflow-hidden rounded-lg border bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-2">Company</th>
                    <th className="px-4 py-2">Role</th>
                    <th className="px-4 py-2">Min CGPA</th>
                    <th className="px-4 py-2">Max Backlogs</th>
                  </tr>
                </thead>
                <tbody>
                  {drives.map((d) => (
                    <tr key={d.id} className="border-t">
                      <td className="px-4 py-2">{d.company.name}</td>
                      <td className="px-4 py-2">{d.jobRole}</td>
                      <td className="px-4 py-2">{d.minCgpa}</td>
                      <td className="px-4 py-2">{d.maxActiveBacklogs}</td>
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