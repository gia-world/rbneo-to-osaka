import type { MemberColor } from "@/lib/types";

/** 값은 옆에 글자로도 보여준다. */
export function ProgressBar({
  percent,
  color,
  label,
}: {
  percent: number;
  color: MemberColor;
  label: string;
}) {
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="block h-1.5 overflow-hidden rounded-full bg-hair"
    >
      <span
        className="block h-full rounded-full"
        style={{ width: `${value}%`, background: `var(--color-m${color})` }}
      />
    </span>
  );
}
