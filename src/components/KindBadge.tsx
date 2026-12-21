import { cx } from "@/lib/cx";
import { HOMEWORK_KIND_LABEL, type HomeworkKind } from "@/lib/types";

const KIND: Record<HomeworkKind, string> = {
  required: "border-soft bg-soft text-ink",
  optional: "border-line text-sub",
  rest: "border-hair bg-hair text-sub",
  race: "border-ink bg-white text-ink",
};

/** 읽기 전용. 종류를 바꿀 때는 Segment를 쓴다. */
export function KindBadge({ kind }: { kind: HomeworkKind }) {
  return (
    <span
      className={cx("shrink-0 rounded-full border px-2.5 text-badge font-semibold", KIND[kind])}
    >
      {HOMEWORK_KIND_LABEL[kind]}
    </span>
  );
}
