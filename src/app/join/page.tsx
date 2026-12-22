import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { KakaoLoginButton } from "@/components/KakaoLoginButton";
import {
  LOGIN_FAILED_NOTE,
  NO_LINK_SCREEN,
  REJOIN_LOGIN_HINT,
  REJOIN_LOGIN_LABEL,
} from "@/lib/join";
import { createClient, getAuthUser } from "@/lib/supabase/server";

/**
 * 초대 링크 없이 들어온 사람 (로그인 전이거나, 로그인했지만 아직 클래스에 없는 사람).
 * 클래스 내용은 초대 링크로 이름까지 확인한 사람만 볼 수 있다.
 * 로그인 전이면 이미 가입한 사람이 다시 들어올 로그인 버튼을 둔다 (가입하지 않았으면 이 화면으로 돌아온다).
 */
export default async function JoinNoticePage(props: PageProps<"/join">) {
  const params = await props.searchParams;
  const user = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getAuthUser() : null;
  if (user) {
    const supabase = await createClient();
    const { data: role } = await supabase.rpc("my_role");
    if (role) redirect("/week");
  }
  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen
        {...NO_LINK_SCREEN}
        note={params.login === "failed" ? LOGIN_FAILED_NOTE : undefined}
        action={
          !user && (
            <KakaoLoginButton next="/join" label={REJOIN_LOGIN_LABEL} hint={REJOIN_LOGIN_HINT} />
          )
        }
      />
    </main>
  );
}
