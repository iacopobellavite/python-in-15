import type { Metadata } from "next";
import { chapters, getLesson } from "@/content";
import ReviewBook from "@/components/ReviewBook";
import TabBar from "@/components/TabBar";
import UpdateNotice from "@/components/UpdateNotice";

export const metadata: Metadata = { title: "Review · Python in 15" };

export default function ReviewPage() {
  const data = chapters.map((c) => ({
    title: c.title,
    lessons: c.lessons.map((id) => {
      const l = getLesson(id)!;
      const concepts = l.steps.flatMap((s) => (s.type === "concept" ? [{ text: s.text, example: s.example }] : []));
      return { id, title: l.title, skill: l.skill ?? "", concepts };
    }),
  }));
  return (
    <>
      <ReviewBook chapters={data} />
      <UpdateNotice />
      <TabBar />
    </>
  );
}
