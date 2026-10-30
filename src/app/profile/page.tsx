"use client";

import { useState } from "react";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [cgpa, setCgpa] = useState("");
  const [backlogs, setBacklogs] = useState("");
  const [saved, setSaved] = useState<null | {
    name: string;
    cgpa: string;
    backlogs: string;
  }>(null);
  const [errors, setErrors] = useState<{
    name?: string;
    cgpa?: string;
    backlogs?: string;
  }>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const newErrors: { name?: string; cgpa?: string; backlogs?: string } = {};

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
      setSaved(null);
      return;
    }

    setSaved({ name, cgpa, backlogs });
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
              className="mt-6 rounded bg-blue-600 px-4 py-2 text-white"
            >
              Save
            </button>
          </form>

          {saved && (
            <p className="mt-4 text-green-700">
              Saved: {saved.name}, CGPA {saved.cgpa}, Backlogs {saved.backlogs}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}