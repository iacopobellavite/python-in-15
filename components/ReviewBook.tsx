"use client";
// Review: every concept card and skill you have unlocked, grouped by chapter. A lesson's concepts
// and skill unlock when the lesson is completed; the rest is shown locked, so you see what's ahead.

import { useEffect, useState } from "react";
import { loadProgress, type Progress } from "@/lib/storage";
import PageHeader from "./PageHeader";
import { LockIcon } from "./PathMap";
import { Chip, CodeBlock, Eyebrow } from "./ui";

export type ReviewLesson = {
  id: string;
  title: string;
  skill: string;
  concepts: { text: string; example?: string }[];
};
export type ReviewChapter = { title: string; lessons: ReviewLesson[] };

export default function ReviewBook({ chapters }: { chapters: ReviewChapter[] }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => setProgress(loadProgress()), []);

  const all = chapters.flatMap((c) => c.lessons);
  const done = (id: string) => !!progress?.completed[id];
  const totalConcepts = all.reduce((n, l) => n + l.concepts.length, 0);
  const gotConcepts = all.filter((l) => done(l.id)).reduce((n, l) => n + l.concepts.length, 0);
  const gotSkills = all.filter((l) => done(l.id)).length;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-32">
      <PageHeader title="Review" progress={progress} />

      {progress && (
        <section className="animate-enter grid grid-cols-2 gap-3">
          <Stat value={gotConcepts} total={totalConcepts} label="concepts unlocked" />
          <Stat value={gotSkills} total={all.length} label="skills learned" />
          {gotSkills > 0 && <p className="col-span-2 px-1 text-[13px] text-muted">Tap a skill to see its concepts.</p>}
        </section>
      )}
      {progress && gotSkills === 0 && (
        <p className="px-1 text-[15px] text-muted">
          Finish a lesson and its key ideas land here, ready to look back at any time.
        </p>
      )}

      {chapters.map((c, ci) => {
        const chapterDone = c.lessons.every((l) => done(l.id));
        return (
          <section key={c.title} className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3 px-1">
              <div>
                <Eyebrow>Chapter {ci + 1}</Eyebrow>
                <h2 className="font-display text-[22px] font-bold text-ink">{c.title}</h2>
              </div>
              {chapterDone && <Chip tone="green">Done</Chip>}
            </div>
            {c.lessons.map((l) =>
              done(l.id) ? (
                <details key={l.id} className="group rounded-sq bg-surface shadow-card">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <Chip tone="green">✓</Chip>
                    <span className="flex-1 text-[16px] font-semibold text-ink">{l.skill}</span>
                    <span className="text-[13px] text-muted">
                      {l.concepts.length} {l.concepts.length === 1 ? "concept" : "concepts"}
                    </span>
                    <span aria-hidden className="text-faint transition-transform group-open:rotate-90">
                      ›
                    </span>
                  </summary>
                  <div className="flex flex-col gap-4 px-4 pb-4">
                    {l.concepts.map((k, i) => (
                      <div key={i} className="flex flex-col gap-2">
                        <p className="text-[15px] leading-relaxed text-ink">{k.text}</p>
                        {k.example && <CodeBlock code={k.example} />}
                      </div>
                    ))}
                  </div>
                </details>
              ) : (
                <div
                  key={l.id}
                  className="flex items-center gap-3 rounded-sq border border-dashed border-[#e6e6e8] px-4 py-3 text-faint"
                >
                  <LockIcon />
                  <span className="flex-1 text-[15px] font-semibold">{l.skill}</span>
                  <span className="text-[13px]">
                    {l.concepts.length} {l.concepts.length === 1 ? "concept" : "concepts"}
                  </span>
                </div>
              ),
            )}
          </section>
        );
      })}
    </main>
  );
}

function Stat({ value, total, label }: { value: number; total: number; label: string }) {
  return (
    <div className="rounded-sq bg-surface p-4 shadow-card">
      <div className="font-display text-[30px] font-bold leading-none text-ink">
        {value}
        <span className="text-[17px] text-faint">/{total}</span>
      </div>
      <div className="mt-1 text-[13px] text-muted">{label}</div>
    </div>
  );
}
