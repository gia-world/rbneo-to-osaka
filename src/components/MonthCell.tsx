import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { DotStatus, MemberColor } from "@/lib/types";
import { KindBadge } from "./KindBadge";
import { StatusDot, statusStyle } from "./StatusDot";

export type CellDot = {
  name: string;
  color: MemberColor;
  status: DotStatus;
  withPersonal: boolean;
  /** 다른 멤버를 강조하는 중이면 흐리게 */
  dim: boolean;
};

/**
 * 먼슬리 달력 한 칸. 전체 보기는 멤버 6명 자리의 동그라미, 개인 보기는 두 줄 글자를 둔다.
 * 그 달이 아닌 칸은 date 없이 빈칸으로 둔다.
 */
export function MonthCell({
  day,
  label,
  isToday = false,
  isRace = false,
  isKeyDay = false,
  dots,
  text,
  onClick,
}: {
  /** 날짜 숫자. 없으면 빈칸 */
  day?: number;
  /** 스크린리더용: "12월 9일, 지혜 대체 완료" */
  label?: string;
  isToday?: boolean;
  isRace?: boolean;
  /** 화·토: 바탕을 옅게 칠하고 테두리를 바탕과 같게 해서 세로 띠처럼 보인다. */
  isKeyDay?: boolean;
  dots?: readonly CellDot[];
  /** 개인 보기 */
  text?: { main: string; sub: string; status: DotStatus; color: MemberColor } | null;
  /** 없으면 누를 수 없는 칸 */
  onClick?: () => void;
}) {
  if (day === undefined) return <span aria-hidden="true" />;

  let body: ReactNode = null;
  if (text) {
    const full = text.status === "done" || text.status === "swapped";
    const color = `var(--color-m${text.color})`;
    body = (
      <>
        <span
          className="w-full rounded-[6px] border-2 py-0.5 text-center text-badge leading-tight font-semibold"
          style={{
            ...statusStyle(text.status, color),
            background: full ? `color-mix(in srgb, ${color} 38%, var(--color-white))` : undefined,
          }}
        >
          {text.main}
        </span>
        {text.sub && (
          <span className="text-center text-badge leading-tight text-sub">{text.sub}</span>
        )}
      </>
    );
  } else if (dots?.some((d) => d.status !== "empty")) {
    body = (
      <span className="grid grid-cols-2 gap-[3px]">
        {dots.map((d) => (
          <span
            key={d.name}
            className={cx(d.status === "empty" && "invisible", d.dim && "opacity-15")}
          >
            <StatusDot status={d.status} color={d.color} withPersonal={d.withPersonal} />
          </span>
        ))}
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      disabled={!onClick}
      onClick={onClick}
      className={cx(
        "flex min-h-12 flex-col items-center gap-[3px] rounded-inner px-px pt-[3px] pb-[5px]",
        isKeyDay ? "bg-key-day" : "bg-white",
        isToday
          ? "border-2 border-accent"
          : isKeyDay
            ? "border border-key-day"
            : "border border-hair",
        "disabled:cursor-default",
      )}
    >
      <span aria-hidden="true" className="num text-title leading-none">
        {day}
      </span>
      {body}
      {isRace && <KindBadge kind="race" />}
    </button>
  );
}
