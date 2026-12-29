"use client";

import { currentStreak, type Progress } from "@/lib/storage";
import { StreakBadge, XPBadge } from "./ui";

export default function PageHeader({ title, progress }: { title: string; progress: Progress | null }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-4">
      <h1 className="font-display whitespace-nowrap text-[30px] font-bold tracking-[-0.01em] text-ink">{title}</h1>
      {progress && (
        <div className="flex flex-wrap justify-end gap-1.5">
          {currentStreak(progress) > 0 && <StreakBadge days={currentStreak(progress)} />}
          <XPBadge xp={progress.xp} />
        </div>
      )}
    </header>
  );
}
