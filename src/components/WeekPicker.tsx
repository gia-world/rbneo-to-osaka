"use client";

import { useState } from "react";
import { TOTAL_WEEKS, clampWeek, weekName, weekRange, weekStartShort } from "@/lib/weeks";
import { BottomSheet } from "./BottomSheet";
import { Chip } from "./Chip";
import { Icon } from "./Icon";

const ARROW =
  "flex h-11 w-10 shrink-0 items-center justify-center rounded-inner disabled:text-line";

/** 화살표로 한 주씩, 주차 이름을 누르면 12주 전체에서 고른다. 숙제가 아직 없는 주엔 "숙제 준비 중". */
export function WeekPicker({
  week,
  registeredWeeks,
  onChange,
}: {
  week: number;
  registeredWeeks: readonly number[];
  onChange: (week: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label="이전 주"
        disabled={week === 1}
        onClick={() => onChange(clampWeek(week - 1))}
        className={ARROW}
      >
        <Icon name="left" size={22} />
      </button>
      <div className="text-center">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setIsOpen(true)}
          className="num flex min-h-11 items-center gap-0.5 text-[2.25rem]"
        >
          {weekName(week)}
          <Icon name="down" size={22} />
        </button>
        <p className="text-small text-sub">{weekRange(week)}</p>
      </div>
      <button
        type="button"
        aria-label="다음 주"
        disabled={week === TOTAL_WEEKS}
        onClick={() => onChange(clampWeek(week + 1))}
        className={ARROW}
      >
        <Icon name="right" size={22} />
      </button>

      {isOpen && (
        <BottomSheet title="주차 고르기" onClose={() => setIsOpen(false)}>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((n) => (
              <Chip
                key={n}
                selected={n === week}
                onClick={() => {
                  onChange(n);
                  setIsOpen(false);
                }}
                note={
                  <>
                    {weekStartShort(n)}
                    <br />
                    {/* 숙제가 있는 주엔 아무것도 붙이지 않는다. */}
                    {registeredWeeks.includes(n) ? "\u00a0" : "숙제 준비 중"}
                  </>
                }
                className="min-h-19"
              >
                {n}주차
              </Chip>
            ))}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
