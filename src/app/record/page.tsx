import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { RecordScreen } from "./RecordScreen";

const text = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function RecordPage(props: PageProps<"/record">) {
  const params = await props.searchParams;
  const { viewer, today, query, data } = await loadClass(params);
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <RecordScreen
        viewer={viewer}
        today={today}
        query={query}
        editId={text(params.edit) ?? null}
        homeworkId={text(params.homework) ?? null}
        date={text(params.date) ?? null}
      />
    </ClassStoreProvider>
  );
}
