import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { DayScreen } from "./DayScreen";

export default async function MonthDayPage(props: PageProps<"/month/[date]">) {
  const { date } = await props.params;
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  const who = Array.isArray(params.who) ? params.who[0] : params.who;
  const from = params.from === "mine" ? "mine" : null;
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <DayScreen
        date={date}
        who={who ?? null}
        from={from}
        viewer={viewer}
        today={today}
        query={query}
      />
    </ClassStoreProvider>
  );
}
