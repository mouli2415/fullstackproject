"use client";

import { useState } from "react";

export default function CounterPage() {
  const [count, setCount] = useState(0);

  return (
    <main className="p-8">
      <p className="text-2xl">Count: {count}</p>
      <button
        onClick={() => setCount(count + 1)}
        className="mt-4 rounded bg-blue-600 px-4 py-2 text-white"
      >
        Add 1
      </button>
    </main>
  );
}