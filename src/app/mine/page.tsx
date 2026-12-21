import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { MineScreen } from "./MineScreen";

export default async function MinePage(props: PageProps<"/mine">) {
  const { viewer, today, query } = resolveViewer(await props.searchParams, SAMPLE_USERS);
  return <MineScreen viewer={viewer} today={today} query={query} />;
}
