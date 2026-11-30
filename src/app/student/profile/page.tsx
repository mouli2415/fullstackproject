"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";

type ResumeMeta = {
  fileName: string;
  mimeType: string;
  size: number;
  updatedAt: string;
};

type Profile = {
  id: number;
  name: string;
  branch: string | null;
  year: number | null;
  graduationYear: number | null;
  enrollmentNo: string | null;
  phone: string | null;
  cgpa: number | null;
  activeBacklogs: number | null;
  tenthPercent: number | null;
  twelfthPercent: number | null;
  academicVerified: boolean;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  resume?: ResumeMeta | null;
};

const BRANCHES = [
  "Computer Science",
  "Information Technology",
  "Electronics & Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Biotechnology",
  "Other",
];

const GRAD_YEARS = [2024, 2025, 2026, 2027, 2028];

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("");
  const [year, setYear] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [resume, setResume] = useState<ResumeMeta | null>(null);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [resumeMessage, setResumeMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) throw new Error("failed");
        const data: Profile | null = await response.json();
        if (data) {
          setProfile(data);
          setName(data.name);
          setBranch(data.branch ?? "");
          setYear(data.year ? String(data.year) : "");
          setGraduationYear(data.graduationYear ? String(data.graduationYear) : "");
          setEnrollmentNo(data.enrollmentNo ?? "");
          setPhone(data.phone ?? "");
          setLinkedinUrl(data.linkedinUrl ?? "");
          setGithubUrl(data.githubUrl ?? "");
          setPortfolioUrl(data.portfolioUrl ?? "");
          setResume(data.resume ?? null);
        }
      } catch {
        setError("Could not load your profile");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    const trimmedName = name.trim();
    const trimmedBranch = branch.trim();
    const trimmedEnrollment = enrollmentNo.trim();
    const parsedYear = Number(year);
    const parsedGradYear = graduationYear ? Number(graduationYear) : null;

    if (trimmedName === "" || trimmedBranch === "" || year.trim() === "") {
      setError("Name, branch and year are required");
      return;
    }
    if (trimmedName.length > 100) { setError("Full name must be at most 100 characters"); return; }
    if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 6) {
      setError("Year must be a whole number between 1 and 6");
      return;
    }
    if (!profile && (trimmedEnrollment.length < 3 || trimmedEnrollment.length > 30)) {
      setError("Enrollment number must be 3 to 30 characters");
      return;
    }
    if (parsedGradYear && (parsedGradYear < 2020 || parsedGradYear > 2035)) {
      setError("Graduation year must be between 2020 and 2035");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: profile ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          branch: trimmedBranch,
          year: parsedYear,
          graduationYear: parsedGradYear,
          enrollmentNo: trimmedEnrollment,
          phone: phone.trim(),
          linkedinUrl: linkedinUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
          portfolioUrl: portfolioUrl.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setProfile(data);
      setMessage(profile ? "Profile updated successfully" : "Profile created successfully");
    } catch {
      setError("Could not reach the server");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;

  // Profile completion
  const fields = [name, branch, year, graduationYear, enrollmentNo, phone, linkedinUrl, githubUrl];
  const filled = fields.filter((f) => f && String(f).trim() !== "").length;
  const completion = Math.round((filled / fields.length) * 100);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <div className="rounded-lg border bg-white px-4 py-2 shadow-sm">
          <p className="text-xs text-gray-500">Profile completion</p>
          <p className="text-lg font-bold text-blue-600">{completion}%</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-800 mb-4">Personal Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm text-gray-600">Full Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)}
              maxLength={100} className="mt-1 w-full rounded border p-2 text-sm" required />
          </div>
          <div>
            <label className="block text-sm text-gray-600">Contact Phone</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              maxLength={20} placeholder="+91 98765 43210" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm text-gray-600">Enrollment Number *</label>
            <input value={enrollmentNo} onChange={(e) => setEnrollmentNo(e.target.value)}
              disabled={profile !== null} minLength={3} maxLength={30}
              className="mt-1 w-full rounded border p-2 text-sm disabled:bg-gray-100" required={!profile} />
            {profile && <p className="mt-1 text-xs text-gray-400">Cannot be changed after creation.</p>}
          </div>
          <div>
            <label className="block text-sm text-gray-600">Current Year (1–6) *</label>
            <input type="number" min={1} max={6} step={1} value={year} onChange={(e) => setYear(e.target.value)}
              className="mt-1 w-full rounded border p-2 text-sm" required />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm text-gray-600">Branch *</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)}
              className="mt-1 w-full rounded border p-2 text-sm" required>
              <option value="">Select branch</option>
              {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600">Graduation Year</label>
            <select value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)}
              className="mt-1 w-full rounded border p-2 text-sm">
              <option value="">Select year</option>
              {GRAD_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <h2 className="mt-6 font-semibold text-gray-800 mb-4">Social & Portfolio Links</h2>
        <div className="grid gap-4">
          <div>
            <label className="block text-sm text-gray-600">LinkedIn URL</label>
            <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..." className="mt-1 w-full rounded border p-2 text-sm" maxLength={300} />
          </div>
          <div>
            <label className="block text-sm text-gray-600">GitHub URL</label>
            <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..." className="mt-1 w-full rounded border p-2 text-sm" maxLength={300} />
          </div>
          <div>
            <label className="block text-sm text-gray-600">Portfolio / Website URL</label>
            <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://..." className="mt-1 w-full rounded border p-2 text-sm" maxLength={300} />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}
        {message && (
          <p className="mt-4 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
        )}

        <button type="submit" disabled={saving}
          className="mt-6 rounded bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving..." : profile ? "Update Profile" : "Create Profile"}
        </button>
      </form>

      {/* Academic Record (read-only) */}
      {profile && (
        <div className="mt-6 max-w-2xl rounded-lg border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Academic Record</h2>
            {profile.academicVerified ? (
              <Badge tone="green">Verified by Placement Cell</Badge>
            ) : (
              <Badge tone="yellow">Pending Verification</Badge>
            )}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            These fields are set by the placement cell after document verification.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded bg-gray-50 p-3">
              <p className="text-xs text-gray-500">CGPA</p>
              <p className="font-semibold">{profile.cgpa ?? "—"}</p>
            </div>
            <div className="rounded bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Active Backlogs</p>
              <p className="font-semibold">{profile.activeBacklogs ?? "—"}</p>
            </div>
            <div className="rounded bg-gray-50 p-3">
              <p className="text-xs text-gray-500">10th %</p>
              <p className="font-semibold">{profile.tenthPercent ?? "—"}</p>
            </div>
            <div className="rounded bg-gray-50 p-3">
              <p className="text-xs text-gray-500">12th %</p>
              <p className="font-semibold">{profile.twelfthPercent ?? "—"}</p>
            </div>
          </div>
        </div>
      )}

      {/* Resume Upload */}
      {profile && (
        <div className="mt-6 max-w-2xl rounded-lg border bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Resume (PDF)</h2>
          <p className="mt-1 text-xs text-gray-500">
            Upload a PDF resume (max 5 MB). The placement cell can download it when reviewing applications.
          </p>

          {resume ? (
            <div className="mt-3 rounded border bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-800">{resume.fileName}</p>
              <p className="text-xs text-gray-500">
                {(resume.size / 1024).toFixed(1)} KB · Updated {new Date(resume.updatedAt).toLocaleDateString()}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <a href="/api/resume?download=1" className="text-xs font-medium text-blue-600 hover:underline">
                  Download resume
                </a>
                <button type="button" disabled={resumeBusy}
                  onClick={async () => {
                    if (!window.confirm("Delete your uploaded resume?")) return;
                    setResumeError(""); setResumeMessage(""); setResumeBusy(true);
                    try {
                      const res = await fetch("/api/resume", { method: "DELETE" });
                      const d = await res.json();
                      if (!res.ok) { setResumeError(d.error || "Could not delete resume"); return; }
                      setResume(null); setResumeMessage("Resume deleted");
                    } catch { setResumeError("Could not reach the server"); }
                    finally { setResumeBusy(false); }
                  }}
                  className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50">
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500">No resume uploaded yet.</p>
          )}

          <label className="mt-4 block text-sm text-gray-600">
            {resume ? "Replace resume (PDF)" : "Upload resume (PDF)"}
          </label>
          <input type="file" accept=".pdf,application/pdf" disabled={resumeBusy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setResumeError(""); setResumeMessage("");
              if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                setResumeError("Only PDF resumes are accepted"); return;
              }
              if (file.size > 5 * 1024 * 1024) { setResumeError("Resume must be 5 MB or smaller"); return; }
              setResumeBusy(true);
              try {
                const fd = new FormData();
                fd.append("file", file);
                const res = await fetch("/api/resume", { method: "POST", body: fd });
                const d = await res.json();
                if (!res.ok) { setResumeError(d.error || "Could not upload resume"); return; }
                setResume(d); setResumeMessage(resume ? "Resume replaced successfully" : "Resume uploaded successfully");
              } catch { setResumeError("Could not reach the server"); }
              finally { setResumeBusy(false); }
            }}
            className="mt-1 block w-full text-sm text-gray-600 file:mr-3 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100" />

          {resumeError && <p role="alert" className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{resumeError}</p>}
          {resumeMessage && <p className="mt-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{resumeMessage}</p>}
        </div>
      )}
    </div>
  );
}
