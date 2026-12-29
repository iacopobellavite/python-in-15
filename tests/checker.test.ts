import { describe, expect, it, vi } from "vitest";
import type { FillStep, PredictStep, WriteStep } from "@/content/schema";
import { checkFill, checkPredict, checkWrite, evaluateWrite, normalizeOutput } from "@/lib/checker";
import type { RunResult } from "@/lib/python/protocol";

const run = (r: Partial<RunResult>): RunResult => ({
  stdout: "", stderr: "", error: null, testError: null, timedOut: false, ...r,
});
const write = (check: WriteStep["check"]): WriteStep => ({ type: "write", prompt: "p", starter: "", check });

describe("predict", () => {
  const step: PredictStep = { type: "predict", code: "print(2+3)", options: ["5", "23"], answer: 0 };
  it("checks the chosen index", () => {
    expect(checkPredict(step, 0).ok).toBe(true);
    expect(checkPredict(step, 1).ok).toBe(false);
  });
});

describe("fill", () => {
  const step: FillStep = { type: "fill", code: "____('hi')", answer: "print" };
  it("ignores surrounding whitespace, not case", () => {
    expect(checkFill(step, "  print ").ok).toBe(true);
    expect(checkFill(step, "Print").ok).toBe(false);
  });
  it("treats single and double quotes alike", () => {
    expect(checkFill({ ...step, answer: "'a'" }, '"a"').ok).toBe(true);
  });
});

describe("write", () => {
  it("normalizes trailing whitespace and newlines", () => {
    expect(normalizeOutput("a  \nb\n\n")).toBe("a\nb");
  });

  it("stdout_equals", () => {
    const s = write({ kind: "stdout_equals", expected: "Hi" });
    expect(evaluateWrite(s, run({ stdout: "Hi\n" })).ok).toBe(true);
    expect(evaluateWrite(s, run({ stdout: "hi\n" })).ok).toBe(false);
  });

  it("stdout_nonempty", () => {
    const s = write({ kind: "stdout_nonempty" });
    expect(evaluateWrite(s, run({ stdout: "x\n" })).ok).toBe(true);
    expect(evaluateWrite(s, run({ stdout: "  \n" })).ok).toBe(false);
  });

  it("tests: assertion message is shown, bare assert gets a hint", () => {
    const s = write({ kind: "tests", tests: "assert x == 7" });
    expect(evaluateWrite(s, run({})).ok).toBe(true);
    expect(evaluateWrite(s, run({ testError: "AssertionError: x should be 7" })).message).toBe("x should be 7");
    expect(evaluateWrite(s, run({ testError: "AssertionError" })).message).toMatch(/doesn't do what was asked/);
    expect(evaluateWrite(s, run({ testError: "NameError: name 'x' is not defined" }))).toEqual({
      ok: false,
      message: "x doesn't exist yet. Create it first.",
    });
  });

  it("tests_and_stdout: tests must pass and something (or the expected text) must be printed", () => {
    const any = write({ kind: "tests_and_stdout", tests: "assert name" });
    expect(evaluateWrite(any, run({ stdout: "Ada\n" })).ok).toBe(true);
    expect(evaluateWrite(any, run({ stdout: "" })).message).toMatch(/Nothing was printed/);
    expect(evaluateWrite(any, run({ stdout: "x\n", testError: "AssertionError: make name" })))
      .toEqual({ ok: false, message: "make name" });
    const exact = write({ kind: "tests_and_stdout", tests: "assert n == 3", expected: "3" });
    expect(evaluateWrite(exact, run({ stdout: "3\n" })).ok).toBe(true);
    expect(evaluateWrite(exact, run({ stdout: "4\n" })).ok).toBe(false);
  });

  it("an error in the user's code (or a timeout) fails any check", () => {
    const s = write({ kind: "stdout_nonempty" });
    const r = evaluateWrite(s, run({ stdout: "x", error: "SyntaxError: invalid syntax" }));
    expect(r).toEqual({ ok: false, message: "SyntaxError: invalid syntax" });
  });

  it("checkWrite passes the test snippet to the runner only for checks that have tests", async () => {
    const runner = vi.fn(async () => run({ stdout: "7\n" }));
    await checkWrite(write({ kind: "tests", tests: "assert x == 7" }), "x = 7", runner);
    expect(runner).toHaveBeenLastCalledWith("x = 7", { tests: "assert x == 7" });
    await checkWrite(write({ kind: "tests_and_stdout", tests: "assert x" }), "x = 1", runner);
    expect(runner).toHaveBeenLastCalledWith("x = 1", { tests: "assert x" });
    await checkWrite(write({ kind: "stdout_nonempty" }), "print(1)", runner);
    expect(runner).toHaveBeenLastCalledWith("print(1)", { tests: undefined });
  });
});
