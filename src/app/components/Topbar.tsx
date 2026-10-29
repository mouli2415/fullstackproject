export default function Topbar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b bg-white px-8 py-4">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-gray-600">Welcome, Mouli</p>
    </header>
  );
}