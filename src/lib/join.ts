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
            title: "이미 코치님이 함께하고 있어요",
            body: "받은 링크가 맞는지 링크를 보내 준 분에게 확인해 주세요.",
          };
    case "app_closed":
      return {
        title: "훈련이 끝났어요",
        body: "오사카 마라톤까지의 훈련이 끝나서 새로 들어올 수 없어요.",
      };
    default:
      return {
        title: "초대 링크가 바뀌었어요",
        body: "링크를 보내 준 분에게 새 링크를 받아 주세요.",
      };
  }
}
