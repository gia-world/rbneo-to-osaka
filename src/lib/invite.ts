import { members } from "./homework.ts";
import type { MemberColor, Role, User } from "./types.ts";

/**
 * 초대 링크: 멤버, 코치, 스탭마다 따로 한 개씩 둔다.
 * 멤버 링크는 멤버가 6명이 되면 저절로 닫히고, 누가 빠져서 자리가 나면 다시 열린다.
 * 지금은 규칙만 두고, Supabase를 붙일 때 초대 테이블과 RLS로 똑같이 막는다.
 */
export const MEMBER_LIMIT = 6;

export type Invite = {
  role: Role;
  /** 링크에 들어가는 코드 */
  code: string;
};

export function isInviteOpen(role: Role, users: readonly User[]): boolean {
  return role !== "member" || members(users).length < MEMBER_LIMIT;
}

/**
 * 초대 링크로 들어온 사람을 더한다. 멤버는 비어 있는 첫 색과 자리를 받는다.
 * 나간 멤버 자리에 새 멤버가 들어오면 그 색과 자리를 이어받고, 들어온 주차부터 달성률을 센다.
 */
export function joinWithInvite(
  role: Role,
  users: readonly User[],
  person: { id: string; name: string },
  week: number,
): { ok: true; users: User[]; user: User } | { ok: false; message: string } {
  if (!isInviteOpen(role, users)) {
    return { ok: false, message: "멤버 자리가 다 찼어요. 코치님께 물어봐 주세요." };
  }
  const order = Math.max(0, ...users.map((u) => u.order)) + 1;
  let user: User = { ...person, role, color: null, order, startWeek: week };

  if (role === "member") {
    const team = members(users);
    const usedColors = new Set(team.map((m) => m.color));
    const usedOrders = new Set(team.map((m) => m.order));
    const color = ([1, 2, 3, 4, 5, 6] as MemberColor[]).find((c) => !usedColors.has(c))!;
    const slot = Array.from({ length: MEMBER_LIMIT }, (_, i) => i + 1).find(
      (o) => !usedOrders.has(o),
    )!;
    user = { ...user, color, order: slot };
    // 코치·스탭이 멤버 자리 번호를 쓰고 있으면 뒤로 민다.
    const others = users.map((u) =>
      u.role !== "member" && u.order === slot ? { ...u, order } : u,
    );
    return { ok: true, users: [...others, user], user };
  }
  return { ok: true, users: [...users, user], user };
}
