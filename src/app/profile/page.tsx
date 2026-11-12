"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

type FormErrors = { name?: string; cgpa?: string; backlogs?: string };

type Profile = {
  id: number;
  name: string;
  cgpa: number;
  activeBacklogs: number;
  createdAt: string;
};

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [cgpa, setCgpa] = useState("");
  const [backlogs, setBacklogs] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const loadProfiles = useCallback(async () => {
    try {
      const response = await fetch("/api/profile");
      if (!response.ok) {
        throw new Error("Request failed");
      }
      const data: Profile[] = await response.json();
      setProfiles(data);
      setListError("");
    } catch {
      setListError("Could not load saved profiles");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const newErrors: FormErrors = {};

    if (name.trim() === "") {
      newErrors.name = "Name is required";
    }

    const cgpaNum = Number(cgpa);
    if (cgpa.trim() === "" || isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      newErrors.cgpa = "CGPA must be a number between 0 and 10";
    }

    const backlogsNum = Number(backlogs);
    if (
      backlogs.trim() === "" ||
      !Number.isInteger(backlogsNum) ||
      backlogsNum < 0 ||
      backlogsNum > 60
    ) {
      newErrors.backlogs = "Backlogs must be a whole number between 0 and 60";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          cgpa: cgpaNum,
          activeBacklogs: backlogsNum,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.error || "Something went wrong");
        return;
      }

      setSuccessMessage(`Saved to database! (id: ${data.id})`);
      await loadProfiles();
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
        <Topbar title="Profile" />
        <main className="p-8">
          <form
            onSubmit={handleSubmit}
            className="max-w-md rounded-lg border bg-white p-6 shadow-sm"
          >
            <label className="block text-sm text-gray-600">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}

            <label className="mt-4 block text-sm text-gray-600">CGPA</label>
            <input
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.cgpa && (
              <p className="mt-1 text-sm text-red-600">{errors.cgpa}</p>
            )}

            <label className="mt-4 block text-sm text-gray-600">
              Active Backlogs
            </label>
            <input
              value={backlogs}
              onChange={(e) => setBacklogs(e.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
            {errors.backlogs && (
              <p className="mt-1 text-sm text-red-600">{errors.backlogs}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </form>

          {serverError && <p className="mt-4 text-red-600">{serverError}</p>}
          {successMessage && (
            <p className="mt-4 text-green-700">{successMessage}</p>
          )}

          <h2 className="mt-10 mb-4 text-lg font-semibold">Saved Profiles</h2>

          {loadingList && <p className="text-gray-500">Loading...</p>}
          {listError && <p className="text-red-600">{listError}</p>}
          {!loadingList && !listError && profiles.length === 0 && (
            <p className="text-gray-500">No profiles saved yet.</p>
          )}

          {profiles.length > 0 && (
            <div className="max-w-2xl overflow-hidden rounded-lg border bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-2">ID</th>
                    <th className="px-4 py-2">Name</th>
                    <th className="px-4 py-2">CGPA</th>
                    <th className="px-4 py-2">Backlogs</th>
                    <th className="px-4 py-2">Saved on</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="px-4 py-2">{p.id}</td>
                      <td className="px-4 py-2">{p.name}</td>
                      <td className="px-4 py-2">{p.cgpa}</td>
                      <td className="px-4 py-2">{p.activeBacklogs}</td>
                      <td className="px-4 py-2">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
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