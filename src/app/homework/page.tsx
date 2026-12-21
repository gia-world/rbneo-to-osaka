import { SAMPLE_USERS } from "@/lib/sample";
import { numberParam, resolveViewer } from "@/lib/viewer";
import { clampWeek } from "@/lib/weeks";
import { HomeworkScreen } from "./HomeworkScreen";

export default async function HomeworkPage(props: PageProps<"/homework">) {
  const params = await props.searchParams;
  const { viewer, today, query } = resolveViewer(params, SAMPLE_USERS);
  const week = numberParam(params.week);
  const day = numberParam(params.day);
  return (
    <HomeworkScreen
      viewer={viewer}
      today={today}
      query={query}
      initialWeek={week === null ? null : clampWeek(week)}
      openDay={day !== null && day >= 0 && day < 7 ? day : null}
    />
  );
}
