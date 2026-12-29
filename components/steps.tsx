"use client";
// One component per step type. Each challenge step owns its action and feedback, and calls
// onSolved() once answered correctly. Lesson content always comes in through props.

import { useState } from "react";
import { BLANK, type ConceptStep, type FillStep, type PredictStep, type WriteStep } from "@/content/schema";
import { checkFill, checkPredict, checkWrite, type CheckResult } from "@/lib/checker";
import { runCode, type RunResult } from "@/lib/python/run";
import CodeEditor from "./CodeEditor";
import { Button, CodeBlock, Feedback, RunOutput } from "./ui";

export type PythonStatus = "loading" | "ready" | "error";

function runLabel(status: PythonStatus, running: boolean, label: string) {
  if (status === "loading") return "Loading Python…";
  if (running) return "Running…";
  return label;
}

/** A run that could not even start (Python failed to load): show it like any other error. */
function failedRun(e: unknown): RunResult {
  const error = e instanceof Error ? e.message : "Python could not run your code.";
  return { stdout: "", stderr: "", error, testError: null, timedOut: false };
}

export function StepConcept({ step, python }: { step: ConceptStep; python: PythonStatus }) {
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const example = step.example;

  async function run() {
    if (!example) return;
    setRunning(true);
    try {
      setResult(await runCode(example));
    } catch (e) {
      setResult(failedRun(e)); // e.g. Python could not reload after a timeout, offline
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[17px] leading-relaxed text-ink">{step.text}</p>
      {example && (
        <>
          <CodeBlock code={example} />
          <Button variant="secondary" onClick={run} disabled={python !== "ready" || running}>
            {runLabel(python, running, "▶ Run it")}
          </Button>
          {result && <RunOutput result={result} />}
        </>
      )}
    </div>
  );
}

export function StepPredict({ step, onSolved }: { step: PredictStep; onSolved: () => void }) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<CheckResult | null>(null);

  function pick(i: number) {
    if (solved || wrong.includes(i)) return;
    const r = checkPredict(step, i);
    setFeedback(r);
    if (r.ok) {
      setSolved(true);
      onSolved();
    } else setWrong((w) => [...w, i]);
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-[20px] font-bold leading-snug text-ink">What does this print?</h2>
      <CodeBlock code={step.code} />
      <div className="flex flex-col gap-2">
        {step.options.map((opt, i) => {
          const isRight = solved && i === step.answer;
          const isWrong = wrong.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              disabled={solved || isWrong}
              className={`min-h-12 whitespace-pre-line rounded-sq-sm border-2 px-4 py-3 text-left font-mono text-base transition-colors ${
                isRight
                  ? "border-green-ink bg-green-soft text-green-ink"
                  : isWrong
                    ? "border-red-soft bg-red-soft text-red-ink/60 line-through"
                    : "border-line bg-surface text-ink shadow-card hover:border-ink/30"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {feedback && <Feedback ok={feedback.ok}>{feedback.message}</Feedback>}
    </div>
  );
}

export function StepFill({ step, onSolved }: { step: FillStep; onSolved: () => void }) {
  const [value, setValue] = useState("");
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<CheckResult | null>(null);
  const [before, after] = step.code.split(BLANK);

  function check() {
    if (solved || !value.trim()) return;
    const r = checkFill(step, value);
    setFeedback(r);
    if (r.ok) {
      setSolved(true);
      onSolved();
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-[20px] font-bold leading-snug text-ink">Fill in the blank</h2>
      <pre className="overflow-x-auto rounded-sq-sm bg-ink px-4 py-3 font-mono text-[15px] leading-relaxed text-[#f2f2f7]">
        {before}
        <input
          aria-label="Your answer for the blank"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && check()}
          readOnly={solved}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          style={{ width: `${Math.max(4, step.answer.length + 1)}ch` }}
          className={`rounded px-1 font-mono text-[16px] outline-none focus:ring-2 focus:ring-[#e8c46a] ${
            solved ? "bg-green-ink text-white" : "bg-[#3a3a3c] text-[#e8c46a]"
          }`}
        />
        {after}
      </pre>
      {!solved && (
        <Button onClick={check} disabled={!value.trim()}>
          Check
        </Button>
      )}
      {feedback && <Feedback ok={feedback.ok}>{feedback.message}</Feedback>}
    </div>
  );
}

export function StepWrite({
  step,
  python,
  onSolved,
}: {
  step: WriteStep;
  python: PythonStatus;
  onSolved: () => void;
}) {
  const [code, setCode] = useState(step.starter);
  const [running, setRunning] = useState(false);
  const [solved, setSolved] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [feedback, setFeedback] = useState<CheckResult | null>(null);

  async function run() {
    setRunning(true);
    try {
      const { result, check } = await checkWrite(step, code, runCode);
      setResult(result);
      setFeedback(check);
      if (check.ok && !solved) {
        setSolved(true);
        onSolved();
      }
    } catch (e) {
      setResult(failedRun(e));
      setFeedback(null);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-[20px] font-bold leading-snug text-ink">{step.prompt}</h2>
      <CodeEditor initial={step.starter} onChange={setCode} />
      <Button onClick={run} disabled={python !== "ready" || running || !code.trim()}>
        {runLabel(python, running, "▶ Run")}
      </Button>
      {result && <RunOutput result={result} />}
      {feedback && !result?.error && <Feedback ok={feedback.ok}>{feedback.message}</Feedback>}
    </div>
  );
}
