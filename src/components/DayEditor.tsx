"use client";

import { cx } from "@/lib/cx";
import { HOMEWORK_KIND_LABEL, type HomeworkKind } from "@/lib/types";
import { DAY_NAMES } from "@/lib/weeks";
import { Chip } from "./Chip";
import { Input, Textarea } from "./Field";
import { KindBadge } from "./KindBadge";
import { Segment } from "./Segment";

type EditableKind = Exclude<HomeworkKind, "race">;

const KIND_OPTIONS = (["required", "optional", "rest"] as const).map((value) => ({
  value,
  label: HOMEWORK_KIND_LABEL[value],
}));

/**
 * 숙제 관리의 요일 한 칸. 접혀 있으면 훈련명, 설명, 종류 뱃지(읽기 전용)만 보이고,
 * 펼치면 종류와 내용을 고치고, 주가 시작하기 전이면 다른 요일과 자리를 바꿀 수 있다.
 * 대회 날(12주차 일요일)은 고치지 않는다.
 */
export function DayEditor({
  dayIndex,
  dayNumber,
  title,
  description,
  kind,
  isOpen,
  onToggle,
  onChange,
  onMove,
  lockedDays = [],
  canMove = true,
}: {
  /** 월=0 */
  dayIndex: number;
  dayNumber: number;
  title: string;
  description: string;
  kind: HomeworkKind;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (changes: { title?: string; description?: string; kind?: EditableKind }) => void;
  /** 다른 요일로 옮기기. 그 요일에 있던 것은 이 요일로 온다. */
  onMove: (to: number) => void;
  /** 옮길 수 없는 요일 (대회 날) */
  lockedDays?: readonly number[];
  /** 그 주가 시작하기 전에만 요일을 옮길 수 있다. */
  canMove?: boolean;
}) {
  const dayName = DAY_NAMES[dayIndex];
  const isRace = kind === "race";
  const name = title.trim() || (kind === "rest" ? "휴식" : "훈련명 없음");

  return (
    <div
      className={cx(
        "rounded-card p-3",
        isOpen ? "border-2 border-accent" : "border-[1.5px] border-hair",
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        disabled={isRace}
        className="flex min-h-11 w-full items-start gap-3 text-left"
      >
        <span className="w-8 shrink-0 text-center">
          <span className="block text-small text-sub">{dayName}</span>
          <span className="num block text-[1.375rem] leading-none">{dayNumber}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <b className="text-title">{name}</b>
            <KindBadge kind={kind} />
          </span>
          {isRace ? (
            <span className="block text-small text-sub">대회 날이라 숙제를 낼 수 없어요</span>
          ) : (
            description &&
            !isOpen && (
              <span className="block text-small whitespace-pre-line text-sub">{description}</span>
            )
          )}
        </span>
        {!isRace && (
          <span className="shrink-0 text-small font-semibold text-accent">
            {isOpen ? "접기" : "수정"}
          </span>
        )}
      </button>

      {isOpen && !isRace && (
        <div className="mt-3 flex flex-col gap-2.5">
          <Segment
            label={`${dayName}요일 종류`}
            options={KIND_OPTIONS}
            value={kind as EditableKind}
            onChange={(value) => onChange({ kind: value })}
          />
          {canMove ? (
            <div role="group" aria-label="요일 옮기기">
              <p className="field-label">요일 옮기기</p>
              <div className="grid grid-cols-7 gap-1">
                {DAY_NAMES.map((day, i) => (
                  <Chip
                    key={day}
                    selected={i === dayIndex}
                    disabled={lockedDays.includes(i)}
                    aria-label={i === dayIndex ? `${day}요일 (지금)` : `${day}요일로 옮기기`}
                    onClick={() => i !== dayIndex && onMove(i)}
                  >
                    {day}
                  </Chip>
                ))}
              </div>
              <p className="mt-1.5 text-small text-sub">
                고른 요일의 숙제와 자리를 바꿔요. 주가 시작되면 옮길 수 없어요.
              </p>
            </div>
          ) : (
            <p className="text-small text-sub">
              이미 시작한 주라 요일은 옮길 수 없어요. 내용과 종류만 고칠 수 있어요.
            </p>
          )}
          <Input
            label="훈련명"
            placeholder="예: 1,600m × 6~7"
            value={title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
          <Textarea
            label="설명"
            rows={4}
            placeholder="페이스, 회복 시간, 조별 안내 등"
            value={description}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
