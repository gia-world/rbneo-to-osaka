import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { DetailScreen } from "./DetailScreen";

export default async function HomeworkDetailPage(props: PageProps<"/week/[homeworkId]">) {
  const { homeworkId } = await props.params;
  const { viewer, today, query } = resolveViewer(await props.searchParams, SAMPLE_USERS);
  return <DetailScreen homeworkId={homeworkId} viewer={viewer} today={today} query={query} />;
}
