"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Path" },
  { href: "/review", label: "Review" },
];

/** Floating capsule at the bottom (thumb zone) to switch between the two main pages. */
export default function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex gap-1 rounded-full bg-surface p-1 shadow-float">
        {tabs.map((t) => {
          const active = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`min-w-28 rounded-full px-5 py-3 text-center text-[15px] font-semibold transition-colors ${
                active ? "bg-ink text-white" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
