// Lesson registry. Path order comes from chapters.json, not from the number in a lesson's id: ids are
// permanent, because saved progress uses them. Every lesson is validated at import time, so an invalid
// lesson file (or a chapter list that doesn't match the files) fails the build.
import { chaptersSchema, lessonSchema, newsSchema, type Lesson } from "./schema";
import rawChapters from "./chapters.json";
import rawNews from "./news.json";
import l01 from "./lessons/01-print.json";
import l02 from "./lessons/02-variables.json";
import l03 from "./lessons/03-types.json";
import l04 from "./lessons/04-strings.json";
import l05 from "./lessons/05-conditions.json";
import l06 from "./lessons/06-loops.json";
import l07 from "./lessons/07-lists.json";
import l08 from "./lessons/08-lists-2.json";
import l09 from "./lessons/09-dictionaries.json";
import l10 from "./lessons/10-dictionary-loops.json";
import l11 from "./lessons/11-functions.json";
import l12 from "./lessons/12-parameters.json";
import l13 from "./lessons/13-return-values.json";
import l14 from "./lessons/14-project-grades.json";
import l15 from "./lessons/15-project-report.json";
import l16 from "./lessons/16-print-more.json";
import l17 from "./lessons/17-update-variables.json";
import l18 from "./lessons/18-arithmetic.json";
import l19 from "./lessons/19-string-tools.json";
import l20 from "./lessons/20-string-index.json";
import l21 from "./lessons/21-receipt.json";
import l22 from "./lessons/22-comparisons.json";
import l23 from "./lessons/23-and-or-not.json";
import l24 from "./lessons/24-loop-text.json";
import l25 from "./lessons/25-break-continue.json";
import l26 from "./lessons/26-change-lists.json";
import l27 from "./lessons/27-challenge-steps.json";
import l28 from "./lessons/28-dict-safe.json";
import l29 from "./lessons/29-dict-update.json";
import l30 from "./lessons/30-counting.json";
import l31 from "./lessons/31-dict-of-lists.json";
import l32 from "./lessons/32-list-of-dicts.json";
import l33 from "./lessons/33-sorted.json";
import l34 from "./lessons/34-nested-loops.json";
import l35 from "./lessons/35-challenge-shop.json";
import l36 from "./lessons/36-default-values.json";
import l37 from "./lessons/37-return-several.json";
import l38 from "./lessons/38-functions-together.json";
import l39 from "./lessons/39-scope.json";
import l40 from "./lessons/40-function-lists.json";
import l41 from "./lessons/41-read-errors.json";
import l42 from "./lessons/42-challenge-trip.json";
import l43 from "./lessons/43-project-quiz.json";
import l44 from "./lessons/44-project-quiz-score.json";
import l45 from "./lessons/45-project-list.json";
import l46 from "./lessons/46-project-basket.json";
import l47 from "./lessons/47-project-words.json";
import l48 from "./lessons/48-project-top-words.json";
import l49 from "./lessons/49-project-budget.json";
import l50 from "./lessons/50-final-challenge.json";

const registry = new Map<string, Lesson>(
  [
    l01, l02, l03, l04, l05, l06, l07, l08, l09, l10,
    l11, l12, l13, l14, l15, l16, l17, l18, l19, l20,
    l21, l22, l23, l24, l25, l26, l27, l28, l29, l30,
    l31, l32, l33, l34, l35, l36, l37, l38, l39, l40,
    l41, l42, l43, l44, l45, l46, l47, l48, l49, l50,
  ].map(
    (raw) => {
      const lesson = lessonSchema.parse(raw);
      return [lesson.id, lesson];
    },
  ),
);

/** Chapters group the path. Together they must list every lesson exactly once. */
export const chapters = chaptersSchema.parse(rawChapters);

export const lessonIds = chapters.flatMap((c) => c.lessons);
if (new Set(lessonIds).size !== lessonIds.length || [...lessonIds].sort().join() !== [...registry.keys()].sort().join()) {
  throw new Error("content/chapters.json must list every lesson exactly once");
}

export const lessons: Lesson[] = lessonIds.map((id) => registry.get(id)!);

export const news = newsSchema.parse(rawNews);

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id);
}

/** 0-based chapter index of a lesson. */
export function chapterOf(id: string): number {
  return chapters.findIndex((c) => c.lessons.includes(id));
}
