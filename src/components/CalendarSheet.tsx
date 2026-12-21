"use client";

import { useState } from "react";
import { addMonths, dayOfMonth, monthGrid, monthName } from "@/lib/dates";
import { DAY_NAMES } from "@/lib/weeks";
import { BottomSheet } from "./BottomSheet";
import { Chip } from "./Chip";
import { WeekStepper } from "./WeekStepper";

/**
 * 날짜를 고르는 달력 창. min~max 밖의 날짜는 누를 수 없다.
 * 여러 달에 걸치면 화살표로 달을 옮긴다.
 */
export function CalendarSheet({
  value,
  min,
  max,
  note,
  onPick,
  onClose,
}: {
  value: string;
  min: string;
  max: string;
  /** 달력 아래 안내 */
  note?: string;
  onPick: (date: string) => void;
  onClose: () => void;
}) {
  const [month, setMonth] = useState(value.slice(0, 7));

  return (
    <BottomSheet title="날짜 고르기" onClose={onClose}>
      <div className="mb-2 flex justify-center">
        <WeekStepper
          label={monthName(month)}
          unit="달"
          canPrev={addMonths(month, -1) >= min.slice(0, 7)}
          canNext={addMonths(month, 1) <= max.slice(0, 7)}
          onPrev={() => setMonth(addMonths(month, -1))}
          onNext={() => setMonth(addMonths(month, 1))}
        />
      </div>
      <div
        aria-hidden="true"
        className="mb-1 grid grid-cols-7 gap-1 text-center text-small text-sub"
      >
        {DAY_NAMES.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthGrid(month)
          .flat()
          .map((date, i) =>
            date ? (
              <Chip
                key={date}
                selected={date === value}
                disabled={date < min || date > max}
                aria-label={`${monthName(month)} ${dayOfMonth(date)}일`}
                onClick={() => onPick(date)}
                className="num text-[1.25rem]"
              >
                {dayOfMonth(date)}
              </Chip>
            ) : (
              <span key={`blank-${i}`} />
            ),
          )}
      </div>
      {note && <p className="mt-3.5 text-small text-sub">{note}</p>}
    </BottomSheet>
  );
}
