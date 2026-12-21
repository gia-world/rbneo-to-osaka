import type { CSSProperties } from "react";
import { cx } from "@/lib/cx";
import { DOT_STATUS_LABEL, type DotStatus, type MemberColor } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

const ICON: Partial<Record<DotStatus, IconName>> = {
  done: "check",
  swapped: "swap",
  moved: "arrowRight",
};

/**
 * 상태별 테두리와 바탕. 먼슬리 개인 보기의 글자 칸도 같은 규칙을 쓴다.
 * 파스텔 테두리는 흰 배경에서 흐려서, 테두리만 있는 표시는 같은 색을 진하게 쓴다.
 */
export function statusStyle(status: DotStatus, color: string): CSSProperties {
  if (status === "empty") return { borderColor: "var(--color-line)", borderStyle: "dashed" };
  if (status === "done" || status === "swapped") return { borderColor: color, background: color };
  return {
    borderColor: `color-mix(in srgb, ${color} 72%, var(--color-ink))`,
    borderStyle: status === "moved" ? "dashed" : "solid",
  };
}

/** 색은 사람, 모양과 기호는 상태를 뜻한다. 범례에는 color와 name을 빼고 쓴다. */
export function StatusDot({
  status,
  color,
  name,
  size = "s",
  withPersonal = false,
}: {
  status: DotStatus;
  color?: MemberColor;
  /** 스크린리더용 이름. 없으면 장식으로 본다. */
  name?: string;
  size?: "s" | "l";
  /** 같은 날 숙제와 개인 러닝을 함께 했을 때 */
  withPersonal?: boolean;
}) {
  const icon = ICON[status];
  const style = statusStyle(status, color ? `var(--color-m${color})` : "var(--color-line)");
  // 작은 원의 CSS 점선 테두리는 사파리에서 가장자리가 잘려 보인다. 점선은 SVG 원으로 그린다.
  const dashed = style.borderStyle === "dashed";
  // 화면에서 2px 선이 되도록 viewBox(24) 단위로 맞춘다. 원은 선까지 viewBox 안에 들어간다.
  const stroke = size === "l" ? (2 * 24) / 22 : (2 * 24) / 19;
  const label = `${name} ${DOT_STATUS_LABEL[status]}${withPersonal ? ", 개인 러닝" : ""}`;

  return (
    <span
      {...(name ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      style={dashed ? { ...style, borderColor: "transparent", borderStyle: "solid" } : style}
      className={cx(
        "relative flex shrink-0 items-center justify-center rounded-full border-2 text-ink",
        size === "l" ? "size-[22px]" : "size-[19px]",
      )}
    >
      {dashed && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="absolute -inset-[2px] size-[calc(100%+4px)]"
        >
          {/* pathLength로 원 둘레를 나눠 점선 10개가 끊김 없이 고르게 놓인다. */}
          <circle
            cx="12"
            cy="12"
            r={12 - stroke / 2}
            fill="none"
            stroke={style.borderColor}
            strokeWidth={stroke}
            pathLength={20}
            strokeDasharray="1.2 0.8"
          />
        </svg>
      )}
      {icon && <Icon name={icon} size={size === "l" ? 14 : 12} weight={3.4} />}
      {withPersonal && (
        <span className="absolute -top-1.5 -right-1.5 flex size-3 items-center justify-center rounded-full bg-ink text-white">
          <Icon name="plus" size={9} weight={4} />
        </span>
      )}
    </span>
  );
}
