import { isMonth } from "@/lib/monthly";
import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { MonthScreen } from "./MonthScreen";

export default async function MonthPage(props: PageProps<"/month">) {
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  const month = Array.isArray(params.month) ? params.month[0] : params.month;
  const who = Array.isArray(params.who) ? params.who[0] : params.who;
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <MonthScreen
        viewer={viewer}
        today={today}
        query={query}
        initialMonth={isMonth(month) ? month : null}
        initialWho={who ?? null}
      />
    </ClassStoreProvider>
  );
}
