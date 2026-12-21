import { cx } from "@/lib/cx";
import { Card } from "./Card";

/** 숫자 몇 개를 한 카드에 나란히 (내 기록: 숙제 달성률, 올린 기록, 평균 RPE). 첫 숫자만 강조색. */
export function StatRow({ items }: { items: readonly { value: string; label: string }[] }) {
  return (
    <Card className="grid auto-cols-fr grid-flow-col text-center">
      {items.map((item, i) => (
        <div key={item.label} className={cx(i > 0 && "border-l border-hair")}>
          <p className={cx("num text-[1.75rem] leading-tight", i === 0 && "text-accent")}>
            {item.value}
          </p>
          <p className="text-small text-sub">{item.label}</p>
        </div>
      ))}
    </Card>
  );
}
