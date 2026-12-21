import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { numberParam } from "@/lib/viewer";
import { clampWeek, weekOf } from "@/lib/weeks";
import { WeekScreen } from "./WeekScreen";

export default async function WeekPage(props: PageProps<"/week">) {
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  const week = clampWeek(numberParam(params.week) ?? weekOf(today));
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <WeekScreen viewer={viewer} today={today} query={query} initialWeek={week} />
    </ClassStoreProvider>
  );
}
