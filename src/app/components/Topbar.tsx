"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Me = { id: number; email: string; role: "STUDENT" | "ADMIN" };

export default function Topbar({ title }: { title: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    async function loadMe() {
      try {
        const response = await fetch("/api/auth/me");
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        if (response.ok) {
          setMe(await response.json());
        }
      } catch {
        // leave the bar without user info if the server is unreachable
      }
    }
    loadMe();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between border-b bg-white px-8 py-4">
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="flex items-center gap-3 text-sm text-gray-600">
        {me && (
          <>
            <span>{me.email}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
              {me.role}
            </span>
            <button
              onClick={handleLogout}
              className="rounded border px-3 py-1 hover:bg-gray-50"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}