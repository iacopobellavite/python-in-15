// Lesson registry. The array order IS the path order. Every lesson is validated at import time,
// so an invalid lesson file (or a chapter list that doesn't match it) fails the build.
import { chaptersSchema, lessonSchema, type Lesson } from "./schema";
import rawChapters from "./chapters.json";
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

export const lessons: Lesson[] = [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10, l11, l12, l13, l14, l15].map(
  (raw) => lessonSchema.parse(raw),
);

export const lessonIds = lessons.map((l) => l.id);

/** Chapters group the path. Together, in order, they must list every lesson exactly once. */
export const chapters = chaptersSchema.parse(rawChapters);
if (chapters.flatMap((c) => c.lessons).join() !== lessonIds.join()) {
  throw new Error("content/chapters.json must list every lesson once, in path order");
}

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id);
}

/** 0-based chapter index of a lesson. */
export function chapterOf(id: string): number {
  return chapters.findIndex((c) => c.lessons.includes(id));
}
