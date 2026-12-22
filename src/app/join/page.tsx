import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { KakaoLoginButton } from "@/components/KakaoLoginButton";
import {
  joinStep,
  kakaoAccountNote,
  kakaoName,
  LOGIN_FAILED_NOTE,
  LOGIN_FOOTNOTE,
  LOGIN_LABEL,
  LOGIN_SCREEN,
  NAME_INTRO,
  WAIT_SCREEN,
} from "@/lib/join";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { JoinForm } from "./JoinForm";
import { WaitActions } from "./WaitActions";

/**
 * 들어오는 곳 하나 (초대 링크 대신 관리자 승인).
 * - 로그인 전: 카카오 로그인
 * - 이미 들어온 사람: 위클리 (멤버가 색을 아직 안 골랐으면 위클리가 색 고르기로 보낸다)
 * - 승인됐지만 아직 프로필이 없음: 이름 확인 → 들어간다
 * - 승인 전: 승인 대기 (데이터는 RLS가 막는다)
 */
export default async function JoinPage(props: PageProps<"/join">) {
  const params = await props.searchParams;
  const user = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getAuthUser() : null;
  let role = null;
  let approval = null;
  if (user) {
    const supabase = await createClient();
    const [roleResult, approvalResult] = await Promise.all([
      supabase.rpc("my_role"),
      supabase.rpc("my_approval"),
    ]);
    role = roleResult.data;
    approval = approvalResult.data;
  }
  const step = joinStep({ signedIn: !!user, role, approval });
  if (step === "week") redirect("/week");

  return (
    <main className="flex flex-1 flex-col">
      {step === "login" && (
        <IntroScreen
          {...LOGIN_SCREEN}
          note={params.login === "failed" ? LOGIN_FAILED_NOTE : undefined}
          action={<KakaoLoginButton next="/join" label={LOGIN_LABEL} footnote={LOGIN_FOOTNOTE} />}
        />
      )}
      {step === "wait" && (
        <IntroScreen
          {...WAIT_SCREEN}
          note={kakaoAccountNote(user?.user_metadata)}
          action={<WaitActions />}
        />
      )}
      {step === "name" && (
        <IntroScreen
          title="이름을 확인해 주세요"
          body={NAME_INTRO}
          action={<JoinForm defaultName={kakaoName(user?.user_metadata)} />}
        />
      )}
    </main>
  );
}
