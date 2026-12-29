"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ConceptStep, Lesson, Step } from "@/content/schema";
import { preloadPython } from "@/lib/python/run";
import { completeLesson, currentStreak, isUnlocked, loadProgress, type Progress } from "@/lib/storage";
import { StepConcept, StepFill, StepPredict, StepWrite, type PythonStatus } from "./steps";
import { Button, ButtonLink, Chip, CodeBlock, Eyebrow, ProgressBar, StreakBadge, XPBadge } from "./ui";

type Completion = { xpGained: number; firstTime: boolean; progress: Progress };

export type ChapterInfo = {
  number: number;
  title: string;
  lessonIds: string[];
  conceptCount: number;
  nextTitle: string | null;
};

export default function LessonPlayer({
  lesson,
  orderedIds,
  previousTitle,
  next,
  chapter,
}: {
  lesson: Lesson;
  orderedIds: string[];
  previousTitle: string | null;
  next: { id: string; title: string } | null;
  chapter: ChapterInfo;
}) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [python, setPython] = useState<PythonStatus>("loading");
  const [pythonError, setPythonError] = useState<string | null>(null);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const completed = useRef(false);
  const pythonStarted = useRef(false);

  const steps = lesson.steps;
  const step = steps[index];
  const finished = index >= steps.length;
  const unlocked = !!progress && isUnlocked(orderedIds, lesson.id, progress);

  // Progress lives in localStorage: read it after mount (no hydration mismatch).
  useEffect(() => setProgress(loadProgress()), []);

  function loadPython() {
    setPython("loading");
    setPythonError(null);
    preloadPython().then(
      () => setPython("ready"),
      (e: Error) => {
        setPython("error");
        setPythonError(e.message);
      },
    );
  }
  // Start loading Python in the background once we know the lesson is open (not for a locked one).
  useEffect(() => {
    if (unlocked && !pythonStarted.current) {
      pythonStarted.current = true;
      loadPython();
    }
  }, [unlocked]);

  useEffect(() => {
    if (finished && !completed.current) {
      completed.current = true;
      setCompletion(completeLesson(lesson.id, lesson.xp));
    }
  }, [finished, lesson.id, lesson.xp]);

  if (!progress) return null;

  if (!unlocked) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="font-display text-[22px] font-bold text-ink">{lesson.title} is locked</h1>
        <p className="text-muted">Finish “{previousTitle}” first.</p>
        <Link href="/" className="font-semibold text-ink underline underline-offset-4">
          Back to the path
        </Link>
      </main>
    );
  }

  if (finished) {
    return <Finished lesson={lesson} completion={completion} next={next} chapter={chapter} />;
  }

  const canContinue = step.type === "concept" || solved;
  const goNext = () => {
    setSolved(false);
    setIndex((i) => i + 1);
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-canvas py-3">
        <Link
          href="/"
          aria-label="Exit lesson"
          className="flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none text-muted hover:bg-line"
        >
          ×
        </Link>
        <ProgressBar value={index / steps.length} label="Lesson progress" />
        <span className="w-10 text-right text-[13px] font-semibold text-muted">
          {index + 1}/{steps.length}
        </span>
      </header>
      <div className="px-1 text-[12px] font-semibold uppercase tracking-[.03em] text-muted">
        Chapter {chapter.number} · {lesson.title}
      </div>

      {python === "error" && (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-sq-sm bg-red-soft px-4 py-2 text-sm text-red-ink">
          <span>{pythonError}</span>
          <button type="button" className="font-semibold underline" onClick={loadPython}>
            Retry
          </button>
        </div>
      )}

      <section className="animate-enter flex flex-1 flex-col gap-4 py-5" key={index}>
        {step.type !== "concept" && <Explain step={step} steps={steps} index={index} />}
        {step.type === "concept" && <StepConcept step={step} python={python} />}
        {step.type === "predict" && <StepPredict step={step} onSolved={() => setSolved(true)} />}
        {step.type === "fill" && <StepFill step={step} onSolved={() => setSolved(true)} />}
        {step.type === "write" && <StepWrite step={step} python={python} onSolved={() => setSolved(true)} />}
      </section>

      <footer className="sticky bottom-0 bg-canvas pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <Button onClick={goNext} disabled={!canContinue}>
          {index === steps.length - 1 ? "Finish" : "Continue"}
        </Button>
      </footer>
    </main>
  );
}

/**
 * "Explain": what you need to know for this challenge, never the answer. Uses the step's own hint;
 * without one, it recalls the concept card the step builds on (the last one before it).
 */
function Explain({ step, steps, index }: { step: Step; steps: Step[]; index: number }) {
  const [open, setOpen] = useState(false);
  const hint = "hint" in step ? step.hint : undefined;
  const concept = steps
    .slice(0, index)
    .reverse()
    .find((s): s is ConceptStep => s.type === "concept");

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="min-h-11 rounded-full bg-blue-soft px-4 text-[14px] font-semibold text-blue-ink"
      >
        {open ? "Hide explanation" : "Explain"}
      </button>
      {open && (
        <div className="animate-enter flex w-full flex-col gap-2 rounded-sq-sm border border-line bg-surface p-4 shadow-card">
          <Eyebrow>What you need to know</Eyebrow>
          {hint ? (
            <p className="text-[15px] leading-relaxed text-ink">{hint}</p>
          ) : (
            concept && (
              <>
                <p className="text-[15px] leading-relaxed text-ink">{concept.text}</p>
                {concept.example && <CodeBlock code={concept.example} />}
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}

function Finished({
  lesson,
  completion,
  next,
  chapter,
}: {
  lesson: Lesson;
  completion: Completion | null;
  next: { id: string; title: string } | null;
  chapter: ChapterInfo;
}) {
  if (!completion) return null;
  const p = completion.progress;
  const done = chapter.lessonIds.filter((id) => p.completed[id]).length;
  const chapterDone = done === chapter.lessonIds.length;
  const concepts = lesson.steps.filter((s) => s.type === "concept").length;
  const nextIsNewChapter = chapter.lessonIds.at(-1) === lesson.id;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 p-6">
      <div className="animate-enter flex flex-col items-center gap-2 text-center">
        <Eyebrow>{chapterDone ? `Chapter ${chapter.number} complete` : "Lesson complete"}</Eyebrow>
        <h1 className="font-display text-[30px] font-bold tracking-[-0.01em] text-ink">{lesson.title}</h1>
        <div className="flex gap-1.5">
          <XPBadge xp={completion.xpGained} />
          <StreakBadge days={currentStreak(p)} />
        </div>
        {!completion.firstTime && (
          <p className="text-[13px] text-muted">XP is earned the first time you finish a lesson.</p>
        )}
      </div>

      <section className="flex flex-col gap-3 rounded-sq-lg bg-surface p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Chip tone="green">New skill</Chip>
          <span className="text-[15px] font-semibold text-ink">{lesson.skill}</span>
        </div>
        <p className="text-[14px] text-muted">
          {concepts} {concepts === 1 ? "concept" : "concepts"} added to Review.
        </p>
        <div className="border-t border-line pt-3">
          <div className="mb-2 flex justify-between text-[13px] text-muted">
            <span>
              Chapter {chapter.number} · {chapter.title}
            </span>
            <span className="font-semibold">
              {done}/{chapter.lessonIds.length}
            </span>
          </div>
          <ProgressBar value={done / chapter.lessonIds.length} label="Chapter progress" />
        </div>
        {chapterDone && (
          <p className="text-[14px] text-ink">
            You unlocked {chapter.conceptCount} concepts and {chapter.lessonIds.length} skills in this chapter.
            {chapter.nextTitle ? ` Up next: Chapter ${chapter.number + 1}, ${chapter.nextTitle}.` : ""}
          </p>
        )}
        {!next && <p className="text-[14px] font-semibold text-green-ink">You finished the whole course.</p>}
      </section>

      <div className="flex flex-col gap-2">
        {next ? (
          <ButtonLink href={`/lesson/${next.id}`}>
            {nextIsNewChapter ? "Start Chapter " + (chapter.number + 1) : "Next lesson"}: {next.title}
          </ButtonLink>
        ) : (
          <ButtonLink href="/review">Open Review</ButtonLink>
        )}
        <ButtonLink href="/" variant="secondary">
          Back to the path
        </ButtonLink>
      </div>
    </main>
  );
}
