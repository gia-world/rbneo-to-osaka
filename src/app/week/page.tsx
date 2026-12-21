import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { WeekScreen } from "./WeekScreen";

export default async function WeekPage(props: PageProps<"/week">) {
  const { viewer, today, query } = resolveViewer(await props.searchParams, SAMPLE_USERS);
  return <WeekScreen viewer={viewer} today={today} query={query} />;
}
