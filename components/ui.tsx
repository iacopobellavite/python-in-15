// Small presentational pieces shared by the steps and pages. Colours come from the tokens in
// app/globals.css (calm UI guide, light theme).
import Link from "next/link";
import type { ReactNode } from "react";
import type { RunResult } from "@/lib/python/protocol";

export function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-sq-sm bg-ink px-4 py-3 font-mono text-[15px] leading-relaxed text-[#f2f2f7]">
      {code}
    </pre>
  );
}

export function Feedback({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div
      role="status"
      className={`animate-enter whitespace-pre-wrap rounded-sq-sm px-4 py-3 text-[15px] font-medium ${
        ok ? "bg-green-soft text-green-ink" : "bg-red-soft text-red-ink"
      }`}
    >
      {children}
    </div>
  );
}

export function RunOutput({ result }: { result: RunResult }) {
  const out = (result.stdout + result.stderr).trimEnd();
  return (
    <div className="rounded-sq-sm border border-line bg-surface px-4 py-3 font-mono text-[14px] shadow-card">
      <div className="mb-1 font-sans text-[11px] font-semibold uppercase tracking-[.03em] text-muted">Output</div>
      {out ? (
        <pre className="whitespace-pre-wrap text-ink">{out}</pre>
      ) : (
        !result.error && <span className="text-faint">(nothing printed)</span>
      )}
      {result.error && <pre className="whitespace-pre-wrap text-red-ink">{result.error}</pre>}
    </div>
  );
}

const press = "transition-transform duration-150 active:scale-[0.97] motion-reduce:transform-none";
const primary = `block w-full rounded-sq-sm bg-ink px-4 py-3.5 text-center text-base font-semibold text-white disabled:bg-[#d8d7d3] disabled:text-white ${press}`;
const secondary = `block w-full rounded-sq-sm border border-line bg-surface px-4 py-3.5 text-center text-base font-semibold text-ink shadow-card disabled:text-faint ${press}`;

export function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={variant === "primary" ? primary : secondary}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  return (
    <Link href={href} className={variant === "primary" ? primary : secondary}>
      {children}
    </Link>
  );
}

type Tone = "yellow" | "green" | "blue" | "red" | "plain";
const tones: Record<Tone, string> = {
  yellow: "bg-yellow-soft text-yellow-ink",
  green: "bg-green-soft text-green-ink",
  blue: "bg-blue-soft text-blue-ink",
  red: "bg-red-soft text-red-ink",
  plain: "bg-line text-muted",
};

export function Chip({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[13px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function XPBadge({ xp }: { xp: number }) {
  return <Chip tone="yellow">{xp} XP</Chip>;
}

export function StreakBadge({ days }: { days: number }) {
  return <Chip tone="red">{days}-day streak</Chip>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative h-2.5 min-h-2.5 flex-1 overflow-hidden rounded-full bg-line"
    >
      <div
        className="absolute inset-y-0 left-0 rounded-full bg-green-ink transition-[width] duration-500 ease-enter"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Small caps label above a title. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="text-[12px] font-semibold uppercase tracking-[.03em] text-muted">{children}</div>;
}
