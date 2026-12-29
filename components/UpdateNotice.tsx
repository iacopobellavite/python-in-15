"use client";
// Tells people who already have the app open that a newer version is live. Shown on Path and Review
// only, so it never interrupts a lesson. Progress is in localStorage, so reloading loses nothing.

import { useEffect, useState } from "react";

const CHECK_EVERY_MS = 5 * 60_000;

export default function UpdateNotice() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stopped = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/version", { cache: "no-store" });
        const { build } = (await res.json()) as { build?: string };
        if (!stopped && build && build !== process.env.NEXT_PUBLIC_BUILD_ID) setReady(true);
      } catch {
        // offline: try again at the next check
      }
    }
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!ready) return null;
  return (
    <div
      role="status"
      className="animate-enter fixed inset-x-0 bottom-24 z-20 mx-auto flex w-[calc(100%-2rem)] max-w-md items-center justify-between gap-3 rounded-sq bg-surface py-2 pl-5 pr-2 shadow-float"
    >
      <span className="text-[15px] font-semibold text-ink">A new version is ready</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-full bg-ink px-5 text-[15px] font-semibold text-white"
      >
        Update
      </button>
    </div>
  );
}
