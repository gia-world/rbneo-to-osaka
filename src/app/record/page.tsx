import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { RecordScreen } from "./RecordScreen";

export default async function RecordPage(props: PageProps<"/record">) {
  const { viewer, today, query } = resolveViewer(await props.searchParams, SAMPLE_USERS);
  return <RecordScreen viewer={viewer} today={today} query={query} />;
}
