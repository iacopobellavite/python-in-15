// The ONLY place Python runs. Pyodide is loaded from the jsDelivr CDN inside this Web Worker.
import type { WorkerRequest, WorkerResponse } from "./protocol";

const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

// Typed by hand: the "webworker" TS lib clashes with "dom" in a single tsconfig.
declare const self: {
  postMessage(msg: WorkerResponse): void;
  onmessage: ((e: MessageEvent<WorkerRequest>) => void) | null;
};

// Minimal shape of the Pyodide API we use.
type PyDict = { destroy(): void };
type Pyodide = {
  globals: { get(name: string): () => PyDict };
  setStdout(o: { batched: (s: string) => void }): void;
  setStderr(o: { batched: (s: string) => void }): void;
  setStdin(o: { error: boolean }): void;
  runPythonAsync(code: string, opts?: { globals?: PyDict }): Promise<unknown>;
};

let pyodide: Promise<Pyodide> | null = null;

function load(): Promise<Pyodide> {
  pyodide ??= (async () => {
    // Turbopack ships this worker as a *classic* worker even with { type: "module" }, and
    // Pyodide refuses to start in a classic worker (it probes importScripts). Hide importScripts
    // while Pyodide loads, so it takes its module-worker path (dynamic import(), which classic
    // workers support too), then restore it for Turbopack's own runtime.
    const g = globalThis as { importScripts?: unknown };
    const importScripts = g.importScripts;
    g.importScripts = undefined;
    try {
      const mod = await import(/* webpackIgnore: true */ `${INDEX_URL}pyodide.mjs`);
      const py = (await mod.loadPyodide({ indexURL: INDEX_URL })) as Pyodide;
      py.setStdin({ error: true }); // input() is not supported in lessons
      return py;
    } finally {
      g.importScripts = importScripts;
    }
  })();
  return pyodide;
}

/** Keep only the last line of a Python traceback, e.g. "NameError: name 'x' is not defined". */
function shortError(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const lines = text.trim().split("\n").filter((l) => l.trim() !== "");
  return lines[lines.length - 1] ?? "Error";
}

function post(msg: WorkerResponse) {
  self.postMessage(msg);
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  let py: Pyodide;
  try {
    py = await load();
  } catch (err) {
    post({ type: "load-error", message: shortError(err) });
    return;
  }
  if (req.type === "load") {
    post({ type: "ready" });
    return;
  }

  let stdout = "";
  let stderr = "";
  py.setStdout({ batched: (s) => (stdout += s + "\n") });
  py.setStderr({ batched: (s) => (stderr += s + "\n") });

  // Fresh namespace per run: runs never leak variables into each other.
  const ns = py.globals.get("dict")();
  let error: string | null = null;
  let testError: string | null = null;
  try {
    await py.runPythonAsync(req.code, { globals: ns });
    if (req.tests) {
      try {
        await py.runPythonAsync(req.tests, { globals: ns });
      } catch (err) {
        testError = shortError(err);
      }
    }
  } catch (err) {
    error = shortError(err);
  } finally {
    ns.destroy();
  }
  post({ type: "result", id: req.id, result: { stdout, stderr, error, testError, timedOut: false } });
};
