import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { DetailScreen } from "./DetailScreen";

export default async function HomeworkDetailPage(props: PageProps<"/week/[homeworkId]">) {
  const { homeworkId } = await props.params;
  const { viewer, today, query, data } = await loadClass(await props.searchParams);
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <DetailScreen homeworkId={homeworkId} viewer={viewer} today={today} query={query} />
    </ClassStoreProvider>
  );
}
