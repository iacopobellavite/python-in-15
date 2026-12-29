import { z } from "zod";

/** Max words on a concept card (product identity: no walls of text). */
export const MAX_CONCEPT_WORDS = 60;

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Max words in a challenge's "Explain" hint: what you need to know, never the answer. */
export const MAX_HINT_WORDS = 40;

const hint = z
  .string()
  .min(1)
  .refine((s) => wordCount(s) <= MAX_HINT_WORDS, {
    message: `Hint must be at most ${MAX_HINT_WORDS} words`,
  })
  .optional();

/** The blank a `fill` step's code must contain exactly once. */
export const BLANK = "____";

export const conceptStep = z.object({
  type: z.literal("concept"),
  text: z
    .string()
    .min(1)
    .refine((s) => wordCount(s) <= MAX_CONCEPT_WORDS, {
      message: `Concept text must be at most ${MAX_CONCEPT_WORDS} words`,
    }),
  example: z.string().optional(),
});

export const predictStep = z
  .object({
    type: z.literal("predict"),
    code: z.string().min(1),
    options: z.array(z.string()).min(2),
    answer: z.number().int().nonnegative(),
    hint,
  })
  .refine((s) => s.answer < s.options.length, {
    message: "answer must be an index into options",
    path: ["answer"],
  });

export const fillStep = z
  .object({
    type: z.literal("fill"),
    code: z.string().min(1),
    answer: z.string().min(1),
    hint,
  })
  .refine((s) => s.code.split(BLANK).length === 2, {
    message: `code must contain the blank ${BLANK} exactly once`,
    path: ["code"],
  });

export const writeCheck = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("stdout_equals"), expected: z.string() }),
  z.object({ kind: z.literal("stdout_nonempty") }),
  z.object({ kind: z.literal("tests"), tests: z.string().min(1) }),
  /** Tests must pass AND the code must print: `expected` exact output, or anything if omitted. */
  z.object({
    kind: z.literal("tests_and_stdout"),
    tests: z.string().min(1),
    expected: z.string().optional(),
  }),
]);

export const writeStep = z.object({
  type: z.literal("write"),
  prompt: z.string().min(1),
  starter: z.string().default(""),
  check: writeCheck,
  hint,
});

export const step = z.union([conceptStep, predictStep, fillStep, writeStep]);

export const lessonSchema = z.object({
  id: z.string().regex(/^\d{2}-[a-z0-9-]+$/, "id must look like 01-print"),
  title: z.string().min(1),
  xp: z.number().int().positive(),
  /** The skill this lesson unlocks in Review, e.g. "Print text". */
  skill: z.string().min(1).optional(),
  steps: z.array(step).min(1),
});

export const chaptersSchema = z
  .array(z.object({ title: z.string().min(1), lessons: z.array(z.string()).min(1) }))
  .min(1);

/** Update notes for people already using the app, newest first. The id is permanent. */
export const newsSchema = z
  .array(z.object({ id: z.string().min(1), title: z.string().min(1), text: z.string().min(1) }))
  .min(1);

export type News = z.infer<typeof newsSchema>[number];
export type Chapter = z.infer<typeof chaptersSchema>[number];
export type ConceptStep = z.infer<typeof conceptStep>;
export type PredictStep = z.infer<typeof predictStep>;
export type FillStep = z.infer<typeof fillStep>;
export type WriteStep = z.infer<typeof writeStep>;
export type WriteCheck = z.infer<typeof writeCheck>;
export type Step = z.infer<typeof step>;
export type Lesson = z.infer<typeof lessonSchema>;
