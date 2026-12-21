import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { colorChoices, needsColor } from "@/lib/class-data";
import { SAMPLE_USERS } from "@/lib/sample";
import { createClient, getAuthUserId } from "@/lib/supabase/server";
import { ColorForm } from "./ColorForm";

/**
 * 가입 마지막 단계: 멤버가 자기 색을 고른다 (코치와 스탭은 없음).
 * 색이 비어 있는 멤버는 위클리 대신 여기로 온다. 개발 중 로그인 전에는 예시로 보여준다.
 */
export default async function ColorPage() {
  const userId = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getAuthUserId() : null;

  if (!userId) {
    if (process.env.NODE_ENV === "production") redirect("/join");
    // 예시: 3번 색 멤버가 빠진 자리
    const rows = SAMPLE_USERS.filter((u) => u.id !== "u3").map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      color: u.color,
      status: "active" as const,
    }));
    return <Screen choices={colorChoices(rows, "new")} preview />;
  }

  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, name, role, color, status");
  const me = profiles?.find((p) => p.id === userId);
  if (!me) redirect("/join");
  if (!needsColor(me)) redirect("/week");
  return <Screen choices={colorChoices(profiles!, userId)} preview={false} />;
}

function Screen(props: { choices: ReturnType<typeof colorChoices>; preview: boolean }) {
  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen
        title="내 컬러를 골라 주세요"
        body="고른 컬러가 달력과 현황표에서 내 컬러가 돼요. 내 자리도 이 칸 순서 그대로예요."
        action={<ColorForm {...props} />}
      />
    </main>
  );
}
