import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEY, completeLesson, currentStreak, emptyProgress, isUnlocked, loadProgress,
} from "@/lib/storage";

function memoryStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}
const day = (s: string) => new Date(`${s}T12:00:00`);

let store: ReturnType<typeof memoryStore>;
beforeEach(() => (store = memoryStore()));

describe("storage", () => {
  it("starts empty, and survives corrupted or foreign data", () => {
    expect(loadProgress(store)).toEqual(emptyProgress());
    store.setItem(STORAGE_KEY, "{not json");
    expect(loadProgress(store)).toEqual(emptyProgress());
    store.setItem(STORAGE_KEY, JSON.stringify({ version: 99 }));
    expect(loadProgress(store)).toEqual(emptyProgress());
    expect(loadProgress(null)).toEqual(emptyProgress());
  });

  it("awards XP only on the first completion and persists it", () => {
    const a = completeLesson("01-print", 10, day("2026-12-20"), store);
    expect(a).toMatchObject({ xpGained: 10, firstTime: true });
    const b = completeLesson("01-print", 10, day("2026-12-20"), store);
    expect(b).toMatchObject({ xpGained: 0, firstTime: false });
    expect(loadProgress(store).xp).toBe(10);
    expect(loadProgress(store).completed["01-print"]).toBeDefined();
  });

  it("streak: same day keeps, next day grows, a missed day resets", () => {
    completeLesson("a", 1, day("2026-12-20"), store);
    expect(completeLesson("b", 1, day("2026-12-20"), store).progress.streak.count).toBe(1);
    expect(completeLesson("c", 1, day("2026-12-21"), store).progress.streak.count).toBe(2);
    expect(completeLesson("d", 1, day("2026-12-23"), store).progress.streak.count).toBe(1);
  });

  it("streak crosses month and year boundaries", () => {
    completeLesson("a", 1, day("2026-12-31"), store);
    expect(completeLesson("b", 1, day("2027-01-01"), store).progress.streak.count).toBe(2);
  });

  it("displayed streak drops to 0 after a missed day", () => {
    const { progress } = completeLesson("a", 1, day("2026-12-20"), store);
    expect(currentStreak(progress, day("2026-12-21"))).toBe(1);
    expect(currentStreak(progress, day("2026-12-22"))).toBe(0);
  });

  it("unlocks a lesson only after the previous one", () => {
    const ids = ["01-print", "02-variables"];
    const p = emptyProgress();
    expect(isUnlocked(ids, "01-print", p)).toBe(true);
    expect(isUnlocked(ids, "02-variables", p)).toBe(false);
    expect(isUnlocked(ids, "nope", p)).toBe(false);
    const done = completeLesson("01-print", 10, day("2026-12-20"), store).progress;
    expect(isUnlocked(ids, "02-variables", done)).toBe(true);
  });
});
