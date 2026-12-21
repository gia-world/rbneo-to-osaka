import { ButtonLink } from "@/components/Button";
import { IntroScreen } from "@/components/IntroScreen";
import { isInviteOpen } from "@/lib/invite";
import { SAMPLE_USERS } from "@/lib/sample";
import type { Role } from "@/lib/types";
import { linkTo } from "@/lib/viewer";

const INVITED_AS: Record<Role, string> = { member: "멤버로", coach: "코치로", staff: "스탭으로" };

/**
 * 초대 링크로 들어온 첫 화면 (?role=member|coach|staff).
 * 멤버 자리가 다 찼으면 멤버 링크는 가입을 막는다. 카카오 로그인은 Supabase를 붙일 때 연결하고,
 * 지금은 예시 데이터의 위클리로 넘어간다.
 */
export default async function JoinPage(props: PageProps<"/join">) {
  const params = await props.searchParams;
  const role: Role = params.role === "coach" || params.role === "staff" ? params.role : "member";

  if (!isInviteOpen(role, SAMPLE_USERS)) {
    return (
      <main className="flex flex-1 flex-col">
        <IntroScreen
          title="멤버 자리가 다 찼어요"
          body="이 클래스는 멤버 6명이 모두 모였어요. 함께하고 싶다면 링크를 보내 준 분에게 알려 주세요."
          note="코치나 스탭으로 초대받았다면, 받은 링크가 맞는지 확인해 주세요."
        />
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen
        title="훈련 인증 보드"
        body={`${INVITED_AS[role]} 초대받았어요. 오사카 마라톤까지 함께 훈련과 숙제를 확인하고 인증해요.`}
        action={
          <ButtonLink
            full
            variant="kakao"
            href={linkTo("/week", "", { as: role === "member" ? null : role })}
          >
            카카오로 시작하기
          </ButtonLink>
        }
      />
    </main>
  );
}
