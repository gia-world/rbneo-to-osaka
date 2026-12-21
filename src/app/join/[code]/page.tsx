import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { KakaoLoginButton } from "@/components/KakaoLoginButton";
import { closedInvite, INVITED_AS, kakaoName } from "@/lib/join";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { JoinForm } from "./JoinForm";

/**
 * 초대 링크 (/join/{code}). 링크의 역할로 들어온다.
 * 로그인 전: 카카오로 시작하기 → 로그인 뒤 이 주소로 돌아와 이름을 확인하고 들어간다.
 * 이미 들어온 사람은 위클리로 보낸다.
 */
export default async function InvitePage(props: PageProps<"/join/[code]">) {
  const { code } = await props.params;
  const params = await props.searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite", { p_code: code });
  const invite = data?.[0];

  if (!invite) {
    return (
      <main className="flex flex-1 flex-col">
        <IntroScreen
          title="초대 링크를 확인해 주세요"
          body="링크가 잘못됐거나 바뀌었어요. 링크를 보내 준 분에게 다시 받아 주세요."
        />
      </main>
    );
  }

  const user = await getAuthUser();
  if (user) {
    const { data: role } = await supabase.rpc("my_role");
    if (role) redirect("/week");
  }

  if (invite.closed_reason) {
    return (
      <main className="flex flex-1 flex-col">
        <IntroScreen
          brand={invite.class_name}
          {...closedInvite(invite.closed_reason, invite.role)}
        />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex flex-1 flex-col">
        <IntroScreen
          brand={invite.class_name}
          title="훈련 인증 보드"
          body={`${INVITED_AS[invite.role]} 초대받았어요. 오사카 마라톤까지 함께 훈련과 숙제를 확인하고 인증해요.`}
          note={
            params.login === "failed"
              ? "카카오 로그인을 마치지 못했어요. 다시 해 주세요."
              : undefined
          }
          action={<KakaoLoginButton next={`/join/${code}`} />}
        />
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen
        brand={invite.class_name}
        title="이름을 확인해 주세요"
        body="멤버들에게 이 이름으로 보여요. 한글 2~4글자로 적어 주세요."
        action={<JoinForm code={code} defaultName={kakaoName(user.user_metadata)} />}
      />
    </main>
  );
}
