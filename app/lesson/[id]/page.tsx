import { Suspense } from "react";
import { notFound } from "next/navigation";
import { chapterOf, chapters, getLesson, lessonIds, lessons } from "@/content";
import LessonPlayer from "@/components/LessonPlayer";

export function generateStaticParams() {
  return lessonIds.map((id) => ({ id }));
}

// params are read inside Suspense so all lesson links share one prefetched App Shell
// (Next.js 16 instant navigations).
export default function LessonPage({ params }: PageProps<"/lesson/[id]">) {
  return (
    <Suspense fallback={null}>
      <Lesson params={params} />
    </Suspense>
  );
}

async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const i = lessonIds.indexOf(id);
  const ci = chapterOf(id);
  const chapter = chapters[ci];
  const next = lessons[i + 1];
  return (
    <LessonPlayer
      key={id} // a new lesson starts from step 1 when navigating lesson → lesson
      lesson={lesson}
      orderedIds={lessonIds}
      previousTitle={i > 0 ? lessons[i - 1].title : null}
      next={next ? { id: next.id, title: next.title } : null}
      chapter={{
        number: ci + 1,
        title: chapter.title,
        lessonIds: chapter.lessons,
        conceptCount: chapter.lessons.reduce(
          (n, lid) => n + getLesson(lid)!.steps.filter((s) => s.type === "concept").length,
          0,
        ),
        nextTitle: chapters[ci + 1]?.title ?? null,
      }}
    />
  );
}
