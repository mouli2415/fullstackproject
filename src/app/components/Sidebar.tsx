import Link from "next/link";

export default function Sidebar() {
  return (
    <aside className="w-60 min-h-screen bg-slate-900 p-4 text-white">
      <h2 className="text-xl font-bold">Placement Platform</h2>

      <nav className="mt-8 flex flex-col gap-2">
        <Link href="/" className="rounded px-3 py-2 hover:bg-slate-700">
          Dashboard
        </Link>
        <Link href="/profile" className="rounded px-3 py-2 hover:bg-slate-700">
          Profile
        </Link>
        <Link href="/evidence" className="rounded px-3 py-2 hover:bg-slate-700">
          Skills and Evidence
        </Link>
        <Link
          href="/eligibility"
          className="rounded px-3 py-2 hover:bg-slate-700"
        >
          Eligibility
        </Link>
        <Link href="/skill-gap" className="rounded px-3 py-2 hover:bg-slate-700">
          Skill Gap
        </Link>
        <Link href="/planner" className="rounded px-3 py-2 hover:bg-slate-700">
          Planner
        </Link>
        <Link href="/progress" className="rounded px-3 py-2 hover:bg-slate-700">
          Progress
        </Link>
        <Link
          href="/admin/drives"
          className="rounded px-3 py-2 hover:bg-slate-700"
        >
          Manage Drives
        </Link>
        <Link
          href="/admin/requirements"
          className="rounded px-3 py-2 hover:bg-slate-700"
        >
          Requirements
        </Link>
      </nav>
    </aside>
  );
}