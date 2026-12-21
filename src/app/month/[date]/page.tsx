import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { DayScreen } from "./DayScreen";

export default async function MonthDayPage(props: PageProps<"/month/[date]">) {
  const { date } = await props.params;
  const params = await props.searchParams;
  const { viewer, today, query } = resolveViewer(params, SAMPLE_USERS);
  const who = Array.isArray(params.who) ? params.who[0] : params.who;
  const from = params.from === "mine" ? "mine" : null;
  return (
    <DayScreen
      date={date}
      who={who ?? null}
      from={from}
      viewer={viewer}
      today={today}
      query={query}
    />
  );
}
