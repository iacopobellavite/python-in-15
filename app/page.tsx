import { chapters, getLesson, news } from "@/content";
import PathMap from "@/components/PathMap";
import TabBar from "@/components/TabBar";
import UpdateNotice from "@/components/UpdateNotice";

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
      <PathMap chapters={data} news={news[0]} />
      <UpdateNotice />
      <TabBar />
    </>
  );
}
