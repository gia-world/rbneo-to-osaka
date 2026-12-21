import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { createClient, getAuthUser } from "@/lib/supabase/server";

/**
 * 초대 링크 없이 들어온 사람 (로그인 전이거나, 로그인했지만 아직 클래스에 없는 사람).
 * 클래스 내용은 초대 링크로 이름까지 확인한 사람만 볼 수 있다.
 */
export default async function JoinNoticePage() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (await getAuthUser())) {
    const supabase = await createClient();
    const { data: role } = await supabase.rpc("my_role");
    if (role) redirect("/week");
  }
  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen
        title="초대 링크로 들어와 주세요"
        body="훈련 인증 보드는 초대받은 멤버, 코치, 스탭만 볼 수 있어요. 받은 초대 링크를 눌러 주세요."
        note="링크가 없다면 링크를 보내 줄 분에게 알려 주세요."
      />
    </main>
  );
}
