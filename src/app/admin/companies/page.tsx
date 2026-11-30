"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/app/components/ui";

type Company = {
  id: number;
  name: string;
  logoUrl: string | null;
  website: string | null;
  industry: string | null;
  description: string | null;
  location: string | null;
  hrContact: string | null;
  hrEmail: string | null;
  status: string;
  _count: { drives: number };
};

const STATUS_OPTS = ["ACTIVE", "INACTIVE", "BLACKLISTED"];
const INDUSTRIES = [
  "Technology",
  "Finance",
  "Consulting",
  "Manufacturing",
  "Healthcare",
  "E-Commerce",
  "Telecom",
  "Automotive",
  "Media",
  "Other",
];

const STATUS_BADGE: Record<string, { tone: "green" | "gray" | "red"; label: string }> = {
  ACTIVE: { tone: "green", label: "Active" },
  INACTIVE: { tone: "gray", label: "Inactive" },
  BLACKLISTED: { tone: "red", label: "Blacklisted" },
};

function emptyForm() {
  return {
    name: "",
    logoUrl: "",
    website: "",
    industry: "",
    description: "",
    location: "",
    hrContact: "",
    hrEmail: "",
    status: "ACTIVE",
  };
}

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/companies");
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Failed to load"); return; }
      setCompanies(data);
    } catch {
      setError("Could not reach server");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/companies")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) { setError(data.error || "Failed to load"); return; }
        setCompanies(data);
      })
      .catch(() => setError("Could not reach server"))
      .finally(() => setLoading(false));
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm());
    setFormError("");
    setShowModal(true);
  }

  function openEdit(c: Company) {
    setEditing(c);
    setForm({
      name: c.name,
      logoUrl: c.logoUrl ?? "",
      website: c.website ?? "",
      industry: c.industry ?? "",
      description: c.description ?? "",
      location: c.location ?? "",
      hrContact: c.hrContact ?? "",
      hrEmail: c.hrEmail ?? "",
      status: c.status,
    });
    setFormError("");
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditing(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) { setFormError("Company name is required"); return; }
    if (form.hrEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.hrEmail)) {
      setFormError("Invalid HR email address");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        logoUrl: form.logoUrl.trim() || null,
        website: form.website.trim() || null,
        industry: form.industry.trim() || null,
        description: form.description.trim() || null,
        location: form.location.trim() || null,
        hrContact: form.hrContact.trim() || null,
        hrEmail: form.hrEmail.trim() || null,
        status: form.status,
      };
      const url = editing ? `/api/companies/${editing.id}` : "/api/companies";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error || "Could not save"); return; }
      setMessage(editing ? "Company updated." : "Company added.");
      closeModal();
      load();
    } catch {
      setFormError("Could not reach server");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Company) {
    if (!window.confirm(`Delete "${c.name}"? This will also affect associated drives.`)) return;
    setDeletingId(c.id);
    setError("");
    setMessage("");
    try {
      const res = await fetch(`/api/companies/${c.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Could not delete"); return; }
      setMessage("Company deleted.");
      load();
    } catch {
      setError("Could not reach server");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = companies.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (industryFilter !== "all" && c.industry !== industryFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.location ?? "").toLowerCase().includes(q) ||
        (c.industry ?? "").toLowerCase().includes(q) ||
        (c.hrEmail ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const industries = [...new Set(companies.map((c) => c.industry).filter(Boolean) as string[])].sort();

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Companies</h1>
          <p className="text-sm text-gray-500">{companies.length} total companies</p>
        </div>
        <button
          onClick={openAdd}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Add Company
        </button>
      </div>

      {error && <p className="mt-3 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {message && <p className="mt-3 rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">{message}</p>}

      {/* Filters */}
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search companies..."
          className="rounded border bg-white px-3 py-1.5 text-sm"
        />
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          className="rounded border bg-white px-3 py-1.5 text-sm"
        >
          <option value="all">All Industries</option>
          {industries.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border bg-white px-3 py-1.5 text-sm"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTS.map((s) => <option key={s} value={s}>{STATUS_BADGE[s].label}</option>)}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <p className="mt-6 text-gray-500">{companies.length === 0 ? "No companies added yet." : "No matching companies found."}</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">HR Contact</th>
                <th className="px-4 py-3">Drives</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const badge = STATUS_BADGE[c.status] ?? { tone: "gray" as const, label: c.status };
                return (
                  <tr key={c.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{c.name}</p>
                      {c.website && (
                        <a href={c.website} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">
                          {c.website}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{c.industry ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-600">{c.location ?? "—"}</td>
                    <td className="px-4 py-3">
                      <p className="text-gray-700">{c.hrContact ?? "—"}</p>
                      {c.hrEmail && <p className="text-xs text-gray-500">{c.hrEmail}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{c._count.drives}</td>
                    <td className="px-4 py-3">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEdit(c)}
                          className="rounded border px-2 py-1 text-xs hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          disabled={deletingId === c.id}
                          className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === c.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{editing ? "Edit Company" : "Add Company"}</h2>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Company Name *</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded border p-2 text-sm" required maxLength={120} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Industry</label>
                  <select value={form.industry} onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                    className="mt-1 w-full rounded border p-2 text-sm">
                    <option value="">Select industry</option>
                    {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Status</label>
                  <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 w-full rounded border p-2 text-sm">
                    {STATUS_OPTS.map((s) => <option key={s} value={s}>{STATUS_BADGE[s].label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Location</label>
                <input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="mt-1 w-full rounded border p-2 text-sm" placeholder="e.g. Bangalore, India" maxLength={100} />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Website URL</label>
                <input value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  className="mt-1 w-full rounded border p-2 text-sm" placeholder="https://..." maxLength={200} />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Logo URL</label>
                <input value={form.logoUrl} onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                  className="mt-1 w-full rounded border p-2 text-sm" placeholder="https://..." maxLength={300} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">HR Contact Name</label>
                  <input value={form.hrContact} onChange={(e) => setForm((f) => ({ ...f, hrContact: e.target.value }))}
                    className="mt-1 w-full rounded border p-2 text-sm" maxLength={100} />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">HR Email</label>
                  <input type="email" value={form.hrEmail} onChange={(e) => setForm((f) => ({ ...f, hrEmail: e.target.value }))}
                    className="mt-1 w-full rounded border p-2 text-sm" maxLength={120} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Description</label>
                <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3} className="mt-1 w-full rounded border p-2 text-sm" maxLength={2000}
                  placeholder="Brief description of the company..." />
              </div>

              {formError && (
                <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
              )}

              <div className="mt-2 flex gap-3">
                <button type="submit" disabled={saving}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? "Saving..." : editing ? "Update Company" : "Add Company"}
                </button>
                <button type="button" onClick={closeModal}
                  className="rounded border px-4 py-2 text-sm hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
