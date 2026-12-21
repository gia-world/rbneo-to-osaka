import { SAMPLE_USERS } from "@/lib/sample";
import { resolveViewer } from "@/lib/viewer";
import { RecordScreen } from "./RecordScreen";

const text = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function RecordPage(props: PageProps<"/record">) {
  const params = await props.searchParams;
  const { viewer, today, query } = resolveViewer(params, SAMPLE_USERS);
  return (
    <RecordScreen
      viewer={viewer}
      today={today}
      query={query}
      editId={text(params.edit) ?? null}
      homeworkId={text(params.homework) ?? null}
      date={text(params.date) ?? null}
    />
  );
}
