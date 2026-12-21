import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { numberParam } from "@/lib/viewer";
import { clampWeek } from "@/lib/weeks";
import { HomeworkScreen } from "./HomeworkScreen";

export default async function HomeworkPage(props: PageProps<"/homework">) {
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  const week = numberParam(params.week);
  const day = numberParam(params.day);
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <HomeworkScreen
        viewer={viewer}
        today={today}
        query={query}
        initialWeek={week === null ? null : clampWeek(week)}
        openDay={day !== null && day >= 0 && day < 7 ? day : null}
      />
    </ClassStoreProvider>
  );
}
