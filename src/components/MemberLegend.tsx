import type { MemberColor } from "@/lib/types";

/**
 * 멤버 색과 이름 안내. 위클리 카드 목록 위에 3명씩 두 줄로 둔다.
 * 색만으로 구분하기 어려워도 현황표의 동그라미와 같은 순서라서 자리로 알아볼 수 있다.
 */
export function MemberLegend({
  members,
}: {
  members: readonly { id: string; name: string; color: MemberColor }[];
}) {
  return (
    <ul aria-label="멤버 색" className="grid grid-cols-3 gap-x-3 gap-y-1 px-1 text-small text-sub">
      {members.map((m) => (
        <li key={m.id} className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full"
            style={{ background: `var(--color-m${m.color})` }}
          />
          <span className="truncate">{m.name}</span>
        </li>
      ))}
    </ul>
  );
}
