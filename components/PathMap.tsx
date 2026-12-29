"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { News } from "@/content/schema";
import { isUnlocked, loadProgress, type Progress } from "@/lib/storage";
import NewsCard from "./NewsCard";
import PageHeader from "./PageHeader";
import { ButtonLink, Chip, Eyebrow, ProgressBar } from "./ui";

export type LessonSummary = { id: string; title: string; skill: string };
export type ChapterSummary = { title: string; lessons: LessonSummary[] };

export default function PathMap({ chapters, news }: { chapters: ChapterSummary[]; news: News }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => setProgress(loadProgress()), []);

  const all = chapters.flatMap((c) => c.lessons);
  const ids = all.map((l) => l.id);
  const doneCount = progress ? all.filter((l) => progress.completed[l.id]).length : 0;
  // The first unlocked, not-yet-completed lesson is "current".
  const current = progress ? all.find((l) => !progress.completed[l.id] && isUnlocked(ids, l.id, progress)) : undefined;
  const currentChapter = current ? chapters.findIndex((c) => c.lessons.some((l) => l.id === current.id)) : -1;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-32">
      <PageHeader title="Python basics" progress={progress} />
      <NewsCard news={news} />

      {progress && (
        <section className="animate-enter flex flex-col gap-4 rounded-sq-lg bg-surface p-5 shadow-card">
          <div className="flex items-baseline justify-between gap-3">
            <Eyebrow>Your progress</Eyebrow>
            <span className="text-[13px] font-semibold text-muted">
              {doneCount} of {all.length} lessons
            </span>
          </div>
          <ProgressBar value={doneCount / all.length} label="Course progress" />
          {current ? (
            <>
              <div>
                <div className="text-[13px] text-muted">
                  Chapter {currentChapter + 1} of {chapters.length} · {chapters[currentChapter].title}
                </div>
                <div className="font-display text-[20px] font-bold text-ink">{current.title}</div>
              </div>
              <ButtonLink href={`/lesson/${current.id}`}>{doneCount === 0 ? "Start" : "Continue"}</ButtonLink>
            </>
          ) : (
            <p className="text-[15px] font-semibold text-green-ink">Course complete. Every concept is in Review.</p>
          )}
        </section>
      )}

      {chapters.map((c, ci) => {
        const done = progress ? c.lessons.filter((l) => progress.completed[l.id]).length : 0;
        const chapterDone = done === c.lessons.length;
        return (
          <section key={c.title} className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3 px-1">
              <div>
                <Eyebrow>Chapter {ci + 1}</Eyebrow>
                <h2 className="font-display text-[22px] font-bold text-ink">{c.title}</h2>
              </div>
              {progress && (
                <Chip tone={chapterDone ? "green" : "plain"}>{chapterDone ? "Done" : `${done}/${c.lessons.length}`}</Chip>
              )}
            </div>
            <ol className="overflow-hidden rounded-sq bg-surface shadow-card">
              {c.lessons.map((l) => {
                const n = ids.indexOf(l.id) + 1;
                const lessonDone = !!progress?.completed[l.id];
                const unlocked = !!progress && isUnlocked(ids, l.id, progress);
                const isCurrent = l.id === current?.id;
                const dot = lessonDone
                  ? "bg-green-soft text-green-ink"
                  : isCurrent
                    ? "bg-ink text-white"
                    : unlocked
                      ? "bg-line text-ink"
                      : "bg-line text-faint";
                const row = (
                  <>
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${dot}`}
                    >
                      {lessonDone ? "✓" : unlocked || !progress ? n : <LockIcon />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[16px] font-semibold ${unlocked ? "text-ink" : "text-faint"}`}>
                        {l.title}
                      </span>
                      <span className={`block text-[13px] ${unlocked ? "text-muted" : "text-faint"}`}>{l.skill}</span>
                    </span>
                    {unlocked && <span className="text-faint" aria-hidden>›</span>}
                  </>
                );
                const cls = "flex min-h-16 items-center gap-3 px-4 py-3";
                return (
                  <li key={l.id} className="border-b border-line last:border-0">
                    {unlocked ? (
                      <Link
                        href={`/lesson/${l.id}`}
                        className={`${cls} hover:bg-canvas`}
                        aria-current={isCurrent ? "step" : undefined}
                      >
                        {row}
                      </Link>
                    ) : (
                      <div className={cls} aria-disabled="true">
                        {row}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </main>
  );
}

export function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-label="Locked">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
