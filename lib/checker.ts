// Checks a step's answer. Pure, except checkWrite, which takes the Python runner as a parameter
// (so this module never imports the worker and stays testable in Node).
import type { FillStep, PredictStep, WriteStep } from "@/content/schema";
import type { RunResult } from "@/lib/python/protocol";

export type CheckResult = { ok: boolean; message: string };

export type Runner = (code: string, opts: { tests?: string }) => Promise<RunResult>;

export function checkPredict(step: PredictStep, choice: number): CheckResult {
  const ok = choice === step.answer;
  return {
    ok,
    message: ok ? "Correct!" : "Not quite. Read the code line by line and try again.",
  };
}

const normalizeFill = (s: string) => s.trim().replace(/\s+/g, " ").replace(/"/g, "'");

export function checkFill(step: FillStep, value: string): CheckResult {
  const ok = normalizeFill(value) === normalizeFill(step.answer);
  return { ok, message: ok ? "Correct!" : "Not quite. Try again." };
}

/** Trailing spaces on each line and trailing blank lines don't matter. */
export const normalizeOutput = (s: string) =>
  s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trimEnd();

/** Turn a "AssertionError: message" into the message; a bare AssertionError into a generic hint. */
function testMessage(testError: string): string {
  const m = testError.match(/^AssertionError:?\s*(.*)$/);
  if (m) return m[1] ? m[1] : "Your code ran, but it doesn't do what was asked yet.";
  const missing = testError.match(/^NameError: name '(\w+)' is not defined/);
  if (missing) return `${missing[1]} doesn't exist yet. Create it first.`;
  return testError;
}

export function evaluateWrite(step: WriteStep, r: RunResult): CheckResult {
  if (r.error) return { ok: false, message: r.error };
  const check = step.check;
  switch (check.kind) {
    case "stdout_nonempty":
      return checkNonempty(r.stdout);
    case "stdout_equals":
      return checkEquals(r.stdout, check.expected);
    case "tests": {
      if (r.testError) return { ok: false, message: testMessage(r.testError) };
      return { ok: true, message: "Correct!" };
    }
    case "tests_and_stdout": {
      if (r.testError) return { ok: false, message: testMessage(r.testError) };
      return check.expected === undefined
        ? checkNonempty(r.stdout)
        : checkEquals(r.stdout, check.expected);
    }
  }
}

function checkNonempty(stdout: string): CheckResult {
  const ok = stdout.trim() !== "";
  return { ok, message: ok ? "Correct!" : "Nothing was printed. Use print(...)." };
}

function checkEquals(stdout: string, expected: string): CheckResult {
  const ok = normalizeOutput(stdout) === normalizeOutput(expected);
  return { ok, message: ok ? "Correct!" : `Expected the output:\n${normalizeOutput(expected)}` };
}

export async function checkWrite(step: WriteStep, code: string, run: Runner) {
  const tests = "tests" in step.check ? step.check.tests : undefined;
  const result = await run(code, { tests });
  return { result, check: evaluateWrite(step, result) };
}
