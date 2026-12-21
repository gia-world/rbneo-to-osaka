import { ClassStoreProvider } from "@/lib/class-store";
import { loadClass } from "@/lib/load-class";
import { MineScreen } from "./MineScreen";

export default async function MinePage(props: PageProps<"/mine">) {
  const { viewer, today, query, data } = await loadClass(await props.searchParams);
  return (
    <ClassStoreProvider data={data} viewerId={viewer.id}>
      <MineScreen viewer={viewer} today={today} query={query} />
    </ClassStoreProvider>
  );
}
