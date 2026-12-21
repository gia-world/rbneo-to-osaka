import { SAMPLE_USERS } from "@/lib/sample";
import { numberParam, resolveViewer } from "@/lib/viewer";
import { clampWeek, weekOf } from "@/lib/weeks";
import { WeekScreen } from "./WeekScreen";

export default async function WeekPage(props: PageProps<"/week">) {
  const params = await props.searchParams;
  const { viewer, today, query } = resolveViewer(params, SAMPLE_USERS);
  const week = clampWeek(numberParam(params.week) ?? weekOf(today));
  return <WeekScreen viewer={viewer} today={today} query={query} initialWeek={week} />;
}
