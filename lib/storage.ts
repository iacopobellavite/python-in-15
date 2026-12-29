// The ONLY module that touches localStorage: progress, XP, streak and the last update note seen.

export const STORAGE_KEY = "brilliant2.progress.v1";
export const NEWS_KEY = "brilliant2.news.v1";

export type Progress = {
  version: 1;
  /** lessonId → first completion */
  completed: Record<string, { completedAt: string; xp: number }>;
  xp: number;
  streak: { count: number; lastDay: string | null };
};

type KV = Pick<Storage, "getItem" | "setItem">;

export const emptyProgress = (): Progress => ({
  version: 1,
  completed: {},
  xp: 0,
  streak: { count: 0, lastDay: null },
});

function defaultStore(): KV | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // e.g. storage disabled
  }
}

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function previousDay(d: Date): string {
  const y = new Date(d);
  y.setDate(y.getDate() - 1);
  return dayKey(y);
}

function isProgress(v: unknown): v is Progress {
  const p = v as Progress;
  return (
    !!p &&
    p.version === 1 &&
    typeof p.xp === "number" &&
    typeof p.completed === "object" &&
    p.completed !== null &&
    typeof p.streak?.count === "number"
  );
}

export function loadProgress(store: KV | null = defaultStore()): Progress {
  if (!store) return emptyProgress();
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed: unknown = JSON.parse(raw);
    return isProgress(parsed) ? parsed : emptyProgress();
  } catch {
    return emptyProgress(); // corrupted data never breaks the app
  }
}

function save(p: Progress, store: KV | null) {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // quota or private mode: progress just isn't persisted
  }
}

/**
 * Record a finished lesson. XP is earned only on the first completion; any completion
 * counts for the daily streak.
 */
export function completeLesson(
  lessonId: string,
  xp: number,
  now: Date = new Date(),
  store: KV | null = defaultStore(),
): { progress: Progress; xpGained: number; firstTime: boolean } {
  const prev = loadProgress(store);
  const firstTime = !prev.completed[lessonId];
  const xpGained = firstTime ? xp : 0;
  const today = dayKey(now);

  let count = prev.streak.count;
  if (prev.streak.lastDay === today) count = Math.max(count, 1);
  else if (prev.streak.lastDay === previousDay(now)) count += 1;
  else count = 1;

  const progress: Progress = {
    ...prev,
    xp: prev.xp + xpGained,
    completed: firstTime
      ? { ...prev.completed, [lessonId]: { completedAt: now.toISOString(), xp } }
      : prev.completed,
    streak: { count, lastDay: today },
  };
  save(progress, store);
  return { progress, xpGained, firstTime };
}

/** Streak to display today: 0 once a full day has been missed. */
export function currentStreak(p: Progress, now: Date = new Date()): number {
  const { lastDay, count } = p.streak;
  return lastDay === dayKey(now) || lastDay === previousDay(now) ? count : 0;
}

/** Unlocked: the first lesson, one already completed (lessons may be added before it), or one whose previous is completed. */
export function isUnlocked(orderedIds: string[], lessonId: string, p: Progress): boolean {
  const i = orderedIds.indexOf(lessonId);
  if (i < 0) return false;
  return i === 0 || !!p.completed[lessonId] || !!p.completed[orderedIds[i - 1]];
}

/** Id of the last update note this person has closed. */
export function newsSeen(store: KV | null = defaultStore()): string | null {
  try {
    return store?.getItem(NEWS_KEY) ?? null;
  } catch {
    return null;
  }
}

export function markNewsSeen(id: string, store: KV | null = defaultStore()) {
  try {
    store?.setItem(NEWS_KEY, id);
  } catch {
    // private mode: the note simply shows again
  }
}
