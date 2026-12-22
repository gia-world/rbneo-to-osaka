import type { Role } from "./types.ts";

/** 한글 2~4글자, 띄어쓰기 없이 (DB의 profiles.name 검사와 같다) */
export function isValidName(name: string): boolean {
  return /^[가-힣]{2,4}$/.test(name);
}

export const NAME_RULE = "이름을 한글 2~4글자로 적어 주세요";

/** 카카오 프로필 이름(name, 없으면 full_name)이 규칙에 맞으면 미리 채운다. */
export function kakaoName(metadata: Record<string, unknown> | undefined): string {
  for (const key of ["name", "full_name"]) {
    const value = metadata?.[key];
    if (typeof value === "string" && isValidName(value.trim())) return value.trim();
  }
  return "";
}

export const INVITED_AS: Record<Role, string> = {
  member: "멤버로",
  coach: "코치로",
  staff: "스탭으로",
};

/** 초대 링크 첫 화면 문구. 멤버는 인증하고, 코치와 스탭은 코멘트를 남긴다. */
export function inviteIntro(role: Role): string {
  const what = role === "member" ? "인증해요." : "코멘트를 남겨요.";
  return `${INVITED_AS[role]} 초대받았어요. 오사카 마라톤까지 함께 훈련과 숙제를 확인하고 ${what}`;
}

/** 이름 확인 설명. 역할과 상관없이 같다. */
export const NAME_INTRO = "클래스 사람들에게 이 이름으로 보여요.";

/** 초대 링크로 가입할 수 없을 때 첫 화면 (get_invite의 closed_reason) */
export function closedInvite(
  reason: string,
  role: Role,
): { title: string; body: string; note?: string } {
  switch (reason) {
    case "full":
      return role === "member"
        ? {
            title: "멤버 자리가 다 찼어요",
            body: "이 클래스는 멤버 6명이 모두 모였어요. 함께하고 싶다면 링크를 보내 준 분에게 알려 주세요.",
            note: "코치나 스탭으로 초대받았다면, 받은 링크가 맞는지 확인해 주세요.",
          }
        : {
            title: "이미 코치님이 가입한 링크예요",
            body: "코치 링크는 한 번만 쓸 수 있어요. 다시 가입해야 한다면 링크를 보내 준 분에게 새 링크를 요청해 주세요.",
            note: "멤버나 스탭으로 초대받았다면, 받은 링크가 맞는지 확인해 주세요.",
          };
    case "app_closed":
      return {
        title: "훈련이 끝났어요",
        body: "훈련이 끝나 새로 가입할 수 없어요.",
      };
    default:
      return {
        title: "이 초대 링크는 더 이상 쓸 수 없어요",
        body: "링크가 꺼졌어요. 새로 가입해야 한다면 링크를 보내 준 분에게 새 링크를 요청해 주세요.",
      };
  }
}

/** 초대 링크를 쓸 수 없을 때도, 이미 가입한 사람은 이 버튼으로 다시 로그인해 들어온다. */
export const REJOIN_LOGIN_LABEL = "카카오로 로그인";
export const REJOIN_LOGIN_HINT = "이미 가입했다면 로그인만 하면 돼요";

/** 초대 링크 없이 들어온 화면 */
export const NO_LINK_SCREEN = {
  title: "초대 링크로 들어와 주세요",
  body: "훈련 인증 보드는 초대받은 사람만 가입할 수 있어요. 받은 초대 링크를 눌러 주세요.",
};

export const LOGIN_FAILED_NOTE = "카카오 로그인을 마치지 못했어요. 다시 해 주세요.";
