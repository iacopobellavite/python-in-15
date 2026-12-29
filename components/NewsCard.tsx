"use client";
// "What's new": the latest entry of content/news.json, shown once to people who have already
// finished a lesson. Someone new has nothing to catch up on.

import { useEffect, useState } from "react";
import type { News } from "@/content/schema";
import { loadProgress, markNewsSeen, newsSeen } from "@/lib/storage";
import { Eyebrow } from "./ui";

export default function NewsCard({ news }: { news: News }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const started = Object.keys(loadProgress().completed).length > 0;
    if (started) setShow(newsSeen() !== news.id);
    else markNewsSeen(news.id);
  }, [news.id]);

  if (!show) return null;
  return (
    <section className="animate-enter flex flex-col gap-2 rounded-sq-lg bg-blue-soft p-5">
      <Eyebrow>What&apos;s new</Eyebrow>
      <h2 className="font-display text-[20px] font-bold text-ink">{news.title}</h2>
      <p className="text-[15px] leading-relaxed text-ink">{news.text}</p>
      <button
        type="button"
        onClick={() => {
          markNewsSeen(news.id);
          setShow(false);
        }}
        className="min-h-11 self-start rounded-full bg-surface px-5 text-[15px] font-semibold text-ink"
      >
        Got it
      </button>
    </section>
  );
}
