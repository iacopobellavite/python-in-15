// Main-thread API to the Pyodide worker. Runs are queued one at a time; each run has a timeout,
// and on timeout the worker is terminated and recreated (an infinite loop never freezes the page).
import type { RunResult, WorkerRequest, WorkerResponse } from "./protocol";

export type { RunResult } from "./protocol";

export const DEFAULT_TIMEOUT_MS = 3000;
/** Loading Pyodide (~10 MB on first visit) is not counted in a run's timeout. */
const LOAD_TIMEOUT_MS = 60_000;

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
let queue: Promise<unknown> = Promise.resolve();

function spawn(): Worker {
  return new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
}

function reset() {
  worker?.terminate();
  worker = null;
  ready = null;
}

/** Start loading Python (idempotent). Resolves once Pyodide is ready in the worker. */
export function preloadPython(): Promise<void> {
  if (ready) return ready;
  const w = (worker = spawn());
  ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reset();
      reject(new Error("Python took too long to load. Check your connection and try again."));
    }, LOAD_TIMEOUT_MS);
    const onMessage = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === "ready" || e.data.type === "load-error") {
        clearTimeout(timer);
        w.removeEventListener("message", onMessage);
        if (e.data.type === "ready") resolve();
        else {
          reset();
          reject(new Error(`Python failed to load: ${e.data.message}`));
        }
      }
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ type: "load" } satisfies WorkerRequest);
  });
  return ready;
}

async function runOnce(code: string, tests: string | undefined, timeoutMs: number): Promise<RunResult> {
  await preloadPython();
  const w = worker!;
  const id = nextId++;
  return new Promise<RunResult>((resolve) => {
    const timer = setTimeout(() => {
      w.removeEventListener("message", onMessage);
      reset(); // kill the stuck worker; the next run spawns a fresh one
      resolve({
        stdout: "",
        stderr: "",
        error: `Your code ran for more than ${timeoutMs / 1000} s and was stopped. Is there an infinite loop?`,
        testError: null,
        timedOut: true,
      });
    }, timeoutMs);
    const onMessage = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === "result" && e.data.id === id) {
        clearTimeout(timer);
        w.removeEventListener("message", onMessage);
        resolve(e.data.result);
      }
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ type: "run", id, code, tests } satisfies WorkerRequest);
  });
}

/** Run Python code in the worker. `tests` (assert snippet) runs after `code`, in the same namespace. */
export function runCode(
  code: string,
  opts: { timeoutMs?: number; tests?: string } = {},
): Promise<RunResult> {
  const run = queue.then(() => runOnce(code, opts.tests, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS));
  queue = run.catch(() => undefined);
  return run;
}
