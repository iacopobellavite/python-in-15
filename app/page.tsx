import { chapters, getLesson } from "@/content";
import PathMap from "@/components/PathMap";
import TabBar from "@/components/TabBar";

export default function Home() {
  const data = chapters.map((c) => ({
    title: c.title,
    lessons: c.lessons.map((id) => {
      const l = getLesson(id)!;
      return { id, title: l.title, skill: l.skill ?? "" };
    }),
  }));
  return (
    <>
      <PathMap chapters={data} />
      <TabBar />
    </>
  );
}
