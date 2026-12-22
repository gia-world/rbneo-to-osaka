import { redirect } from "next/navigation";
import { IntroScreen } from "@/components/IntroScreen";
import { KakaoLoginButton } from "@/components/KakaoLoginButton";
import {
  closedInvite,
  inviteIntro,
  kakaoName,
  LOGIN_FAILED_NOTE,
  NAME_INTRO,
  REJOIN_LOGIN_HINT,
  REJOIN_LOGIN_LABEL,
} from "@/lib/join";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { JoinForm } from "./JoinForm";

/**
 * 초대 링크 (/join/{code}). 링크의 역할로 들어온다.
 * 로그인 전: 카카오로 시작하기 → 로그인 뒤 이 주소로 돌아와 이름을 확인하고 들어간다.
 * 이미 들어온 사람은 위클리로 보낸다.
 * 링크를 쓸 수 없어도(자리 참, 링크 꺼짐, 보기 전용) 로그인 전이면 "이미 가입했다면" 로그인 버튼을 둔다.
 * 로그인 뒤 가입한 사람이면 위클리로, 아니면 같은 안내로 돌아온다 (새 가입은 DB도 막는다).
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
          {...(params.login === "failed" && { note: LOGIN_FAILED_NOTE })}
          action={
            !user && (
              <KakaoLoginButton
                next={`/join/${code}`}
                label={REJOIN_LOGIN_LABEL}
                hint={REJOIN_LOGIN_HINT}
              />
            )
          }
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
          body={inviteIntro(invite.role)}
          note={params.login === "failed" ? LOGIN_FAILED_NOTE : undefined}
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
        body={NAME_INTRO}
        action={<JoinForm code={code} defaultName={kakaoName(user.user_metadata)} />}
      />
    </main>
  );
}
