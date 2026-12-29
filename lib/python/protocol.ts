/** Messages between run.ts (main thread) and worker.ts (Pyodide). */

export type RunResult = {
  stdout: string;
  stderr: string;
  /** Error raised by the user's code (last traceback line), or a timeout message. */
  error: string | null;
  /** Error raised by the step's test snippet, run after the user's code. */
  testError: string | null;
  timedOut: boolean;
};

export type WorkerRequest =
  | { type: "load" }
  | { type: "run"; id: number; code: string; tests?: string };

export type WorkerResponse =
  | { type: "ready" }
  | { type: "load-error"; message: string }
  | { type: "result"; id: number; result: RunResult };
