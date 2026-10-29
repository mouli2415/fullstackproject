export default function Sidebar() {
  return (
    <aside className="w-60 min-h-screen bg-slate-900 p-4 text-white">
      <h2 className="text-xl font-bold">Placement Platform</h2>

      <nav className="mt-8 flex flex-col gap-2">
        <p className="rounded px-3 py-2 hover:bg-slate-700">Dashboard</p>
        <p className="rounded px-3 py-2 hover:bg-slate-700">Profile</p>
        <p className="rounded px-3 py-2 hover:bg-slate-700">Companies</p>
        <p className="rounded px-3 py-2 hover:bg-slate-700">Readiness</p>
      </nav>
    </aside>
  );
}