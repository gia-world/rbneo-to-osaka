import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { linkTo, numberParam } from "@/lib/viewer";
import { clampWeek } from "@/lib/weeks";
import { HomeworkScreen } from "./HomeworkScreen";

export default async function HomeworkPage(props: PageProps<"/homework">) {
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  const week = numberParam(params.week);
  const day = numberParam(params.day);
  const from = typeof params.from === "string" ? params.from : null;
  // 숙제 상세의 "숙제 수정"으로 들어오면 위쪽 "숙제 상세로"로 돌아간다.
  const backHref =
    from && data.homework.some((h) => h.id === from)
      ? linkTo(`/week/${encodeURIComponent(from)}`, query)
      : null;
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <HomeworkScreen
        viewer={viewer}
        today={today}
        query={query}
        initialWeek={week === null ? null : clampWeek(week)}
        openDay={day !== null && day >= 0 && day < 7 ? day : null}
        backHref={backHref}
      />
    </ClassStoreProvider>
  );
}
