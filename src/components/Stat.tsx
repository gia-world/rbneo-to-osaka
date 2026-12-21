import { cx } from "@/lib/cx";

/** 크게 보여주는 숫자 하나와 설명 (내 필수 숙제 3/4, 팀 달성률 95%). */
export function Stat({
  value,
  label,
  tone = "accent",
  align = "right",
}: {
  value: string;
  label: string;
  tone?: "accent" | "ink";
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : "text-left"}>
      <p className={cx("num text-[2.5rem] leading-none", tone === "accent" && "text-accent")}>
        {value}
      </p>
      <p className="mt-0.5 text-small text-sub">{label}</p>
    </div>
  );
}
