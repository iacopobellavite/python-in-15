import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chapters, lessonIds, lessons } from "@/content";
import { lessonSchema } from "@/content/schema";

const dir = join(__dirname, "..", "content", "lessons");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));

describe("lesson files", () => {
  it.each(files)("%s is valid and its id matches the file name", (f) => {
    const lesson = lessonSchema.parse(JSON.parse(readFileSync(join(dir, f), "utf8")));
    expect(lesson.id).toBe(f.replace(/\.json$/, ""));
  });

  it("every file is registered in content/index.ts, ids unique", () => {
    expect([...lessonIds].sort()).toEqual(files.map((f) => f.replace(/\.json$/, "")).sort());
    expect(new Set(lessonIds).size).toBe(lessonIds.length);
  });

  it("every lesson uses all 4 step types and has 3-5 challenges", () => {
    for (const l of lessons) {
      const types = new Set(l.steps.map((s) => s.type));
      expect([...types].sort(), l.id).toEqual(["concept", "fill", "predict", "write"]);
      const challenges = l.steps.filter((s) => s.type !== "concept").length;
      expect(challenges, l.id).toBeGreaterThanOrEqual(3);
      expect(challenges, l.id).toBeLessThanOrEqual(5);
    }
  });

  it("every lesson names the skill it unlocks; chapters cover the path in order", () => {
    for (const l of lessons) expect(l.skill, l.id).toBeTruthy();
    expect(chapters.flatMap((c) => c.lessons)).toEqual(lessonIds);
  });
});

describe("schema rules", () => {
  const base = { id: "99-test", title: "T", xp: 5 };

  it("rejects a concept card over 60 words", () => {
    const text = Array(61).fill("word").join(" ");
    expect(lessonSchema.safeParse({ ...base, steps: [{ type: "concept", text }] }).success).toBe(false);
  });

  it("rejects a predict answer out of range", () => {
    const step = { type: "predict", code: "print(1)", options: ["1", "2"], answer: 2 };
    expect(lessonSchema.safeParse({ ...base, steps: [step] }).success).toBe(false);
  });

  it("rejects a fill step without exactly one blank", () => {
    const step = { type: "fill", code: "print('x')", answer: "print" };
    expect(lessonSchema.safeParse({ ...base, steps: [step] }).success).toBe(false);
  });

  it("rejects a hint over 40 words", () => {
    const hint = Array(41).fill("word").join(" ");
    const step = { type: "fill", code: "print(____)", answer: "1", hint };
    expect(lessonSchema.safeParse({ ...base, steps: [step] }).success).toBe(false);
  });

  it("rejects an unknown check kind and a bad id", () => {
    const step = { type: "write", prompt: "p", check: { kind: "magic" } };
    expect(lessonSchema.safeParse({ ...base, steps: [step] }).success).toBe(false);
    const ok = { type: "concept", text: "hi" };
    expect(lessonSchema.safeParse({ ...base, id: "intro", steps: [ok] }).success).toBe(false);
  });

  it("tests_and_stdout needs tests; expected is optional", () => {
    const step = (check: object) => ({ type: "write", prompt: "p", check });
    const parse = (check: object) => lessonSchema.safeParse({ ...base, steps: [step(check)] }).success;
    expect(parse({ kind: "tests_and_stdout" })).toBe(false);
    expect(parse({ kind: "tests_and_stdout", tests: "assert x" })).toBe(true);
    expect(parse({ kind: "tests_and_stdout", tests: "assert x", expected: "1" })).toBe(true);
  });

  it("defaults a write step's starter to empty", () => {
    const step = { type: "write", prompt: "p", check: { kind: "stdout_nonempty" } };
    const l = lessonSchema.parse({ ...base, steps: [step] });
    expect(l.steps[0]).toMatchObject({ starter: "" });
  });
});
