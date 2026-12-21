import { isDateString, todayInSeoul } from "./dates.ts";
import type { Role, User } from "./types.ts";

type SearchParams = Record<string, string | string[] | undefined>;

const ROLES: readonly Role[] = ["member", "coach", "staff"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * 로그인이 붙기 전까지 쓰는 확인용 설정.
 * `?as=coach`, `?as=staff`로 역할을, `?today=2026-12-12`로 오늘 날짜를 바꿔 볼 수 있다.
 * 없으면 첫 번째 멤버와 한국 시간 기준 오늘.
 */
export function resolveViewer(
  params: SearchParams,
  users: readonly User[],
  now: Date = new Date(),
): { viewer: User; today: string; query: string } {
  const as = first(params.as);
  const role = ROLES.find((r) => r === as) ?? "member";
  const viewer = [...users].sort((a, b) => a.order - b.order).find((u) => u.role === role);
  if (!viewer) throw new Error(`${role} 계정이 없어요`);

  const todayParam = first(params.today);
  const today = isDateString(todayParam) ? todayParam : todayInSeoul(now);

  // 다른 화면으로 넘어갈 때 같은 설정을 이어 쓰기 위한 쿼리
  const query = new URLSearchParams({
    ...(role !== "member" && { as: role }),
    ...(isDateString(todayParam) && { today: todayParam }),
  }).toString();

  return { viewer, today, query: query ? `?${query}` : "" };
}

/** 확인용 설정을 이어 붙인 주소. extra 값이 null이면 뺀다. */
export function linkTo(
  path: string,
  query: string,
  extra: Record<string, string | number | null> = {},
): string {
  const params = new URLSearchParams(query);
  for (const [key, value] of Object.entries(extra)) {
    if (value === null) params.delete(key);
    else params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

/** 주소의 숫자 값 (?week=3). 없거나 숫자가 아니면 null. */
export function numberParam(value: string | string[] | undefined): number | null {
  const text = Array.isArray(value) ? value[0] : value;
  const number = Number(text);
  return text && Number.isInteger(number) ? number : null;
}

/** 사진 크게 보기의 다운로드 버튼은 코치에게만 보인다 (사진은 모두가 볼 수 있다). */
export function canDownloadPhotos(role: Role): boolean {
  return role === "coach";
}
