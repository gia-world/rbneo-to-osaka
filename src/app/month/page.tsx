import { isMonth } from "@/lib/monthly";
import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { MonthScreen } from "./MonthScreen";

export default async function MonthPage(props: PageProps<"/month">) {
  const params = await props.searchParams;
  const { viewer, today, query } = resolveViewer(params, SAMPLE_USERS);
  const month = Array.isArray(params.month) ? params.month[0] : params.month;
  const who = Array.isArray(params.who) ? params.who[0] : params.who;
  return (
    <MonthScreen
      viewer={viewer}
      today={today}
      query={query}
      initialMonth={isMonth(month) ? month : null}
      initialWho={who ?? null}
    />
  );
}
