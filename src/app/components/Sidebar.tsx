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
        <p className="rounded px-3 py-2 text-slate-400">Companies (soon)</p>
        <p className="rounded px-3 py-2 text-slate-400">Readiness (soon)</p>
      </nav>
    </aside>
  );
}