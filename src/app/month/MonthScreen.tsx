"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MemberRate } from "@/components/MemberRate";
import { MonthCell } from "@/components/MonthCell";
import { PageShell } from "@/components/PageShell";
import { Segment } from "@/components/Segment";
import { StatusDot } from "@/components/StatusDot";
import { WeekStepper } from "@/components/WeekStepper";
import { addMonths, dayOfMonth, isKeyDay, KEY_DAY_INDEXES, monthName } from "@/lib/dates";
import { cx } from "@/lib/cx";
import { members } from "@/lib/homework";
import { defaultMonth, MONTHS, monthView } from "@/lib/monthly";
import { useClassStore } from "@/lib/class-store";
import { DOT_STATUS_LABEL, type DotStatus, type User } from "@/lib/types";
import { seasonMode } from "@/lib/season";
import { linkTo } from "@/lib/viewer";
import { DAY_NAMES } from "@/lib/weeks";

const VIEWS = [
  { value: "all", label: "전체" },
  { value: "one", label: "개인" },
] as const;

const LEGEND: readonly DotStatus[] = ["done", "swapped", "personal", "moved"];

export function MonthScreen({
  viewer,
  today,
  query,
  initialMonth,
  initialWho,
}: {
  viewer: User;
  today: string;
  query: string;
  initialMonth: string | null;
  /** 있으면 개인 보기 */
  initialWho: string | null;
}) {
  const router = useRouter();
  const { settings, users, homework, submissions } = useClassStore();
  const team = members(users);
  const me = team.find((m) => m.id === viewer.id) ?? team[0];

  const [month, setMonth] = useState(() => initialMonth ?? defaultMonth(today));
  const [view, setView] = useState<"all" | "one">(
    team.some((m) => m.id === initialWho) ? "one" : "all",
  );
  const [who, setWho] = useState(() => team.find((m) => m.id === initialWho) ?? me);
  /** 전체 보기에서 강조한 멤버 */
  const [highlight, setHighlight] = useState<string | null>(null);

  // 날짜에서 돌아와도 같은 달과 보기가 남게 주소에 적어 둔다.
  function remember(next: { month?: string; who?: string | null }) {
    const m = next.month ?? month;
    const w = next.who !== undefined ? next.who : view === "one" ? who.id : null;
    router.replace(linkTo("/month", query, { month: m, who: w }), { scroll: false });
  }

  const index = MONTHS.indexOf(month);
  const isAll = view === "all";
  const data = monthView({
    month,
    who: isAll ? null : who.id,
    users,
    homework,
    submissions,
    today,
    startWeek: settings.achievementStartWeek,
  });

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab="month"
      query={query}
      header={
        <div className="flex items-center justify-between gap-3">
          <div className="-ml-3">
            <WeekStepper
              unit="달"
              label={
                <h1 className="min-w-12 text-center text-page font-bold">{monthName(month)}</h1>
              }
              canPrev={index > 0}
              canNext={index < MONTHS.length - 1}
              onPrev={() => {
                const next = addMonths(month, -1);
                setMonth(next);
                remember({ month: next });
              }}
              onNext={() => {
                const next = addMonths(month, 1);
                setMonth(next);
                remember({ month: next });
              }}
            />
          </div>
          <div className="w-36">
            <Segment
              label="보기"
              options={VIEWS}
              value={view}
              onChange={(next) => {
                setView(next);
                setHighlight(null);
                remember({ who: next === "one" ? who.id : null });
              }}
            />
          </div>
        </div>
      }
    >
      <div className="flex items-center gap-3.5">
        <div className="w-21 shrink-0">
          <p className="num text-[2.5rem] leading-none">
            {data.rate === null ? "–" : `${data.rate}%`}
          </p>
          <p className="mt-1 text-small text-sub">{isAll ? "팀 달성률" : `${who.name} 달성률`}</p>
          {!isAll && (
            <p className="text-small text-sub">
              전체 누적{" "}
              <b className="num text-ink">
                {data.cumulativeRate === null ? "–" : `${data.cumulativeRate}%`}
              </b>
            </p>
          )}
          {/* 개인 보기에서는 개인 러닝 횟수를 보이지 않는다 (달력의 테두리 동그라미로 보인다). */}
          {isAll && <p className="text-small text-sub">개인 러닝 {data.personalRuns}회</p>}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-1.5 gap-y-1">
          {data.members.map(({ user: m, rate }) => (
            <MemberRate
              key={m.id}
              name={m.name}
              color={m.color!}
              percent={rate}
              selected={isAll ? highlight === m.id : who.id === m.id}
              onClick={() => {
                if (isAll) return setHighlight(highlight === m.id ? null : m.id);
                setWho(m);
                remember({ who: m.id });
              }}
            />
          ))}
        </div>
      </div>

      <div>
        <div aria-hidden="true" className="mb-1 grid grid-cols-7 text-center text-small text-sub">
          {DAY_NAMES.map((d, i) => (
            <span key={d} className={cx(KEY_DAY_INDEXES.includes(i) && "font-bold text-ink")}>
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-[3px]">
          {data.cells.map((cell, i) =>
            cell === null ? (
              <MonthCell key={`empty-${i}`} />
            ) : (
              <MonthCell
                key={cell.date}
                day={dayOfMonth(cell.date)}
                label={cell.label}
                isToday={cell.date === today}
                isRace={cell.isRace}
                isKeyDay={isKeyDay(cell.date)}
                dots={
                  isAll
                    ? cell.marks.map(({ user, mark }) => ({
                        name: user.name,
                        color: user.color!,
                        status: mark.status,
                        withPersonal: mark.withPersonal,
                        dim: highlight !== null && highlight !== user.id,
                      }))
                    : undefined
                }
                text={
                  cell.text && {
                    ...cell.text,
                    status: cell.marks.find((m) => m.user.id === who.id)!.mark.status,
                    color: who.color!,
                  }
                }
                onClick={
                  cell.canOpen
                    ? () =>
                        router.push(
                          linkTo(`/month/${cell.date}`, query, { who: isAll ? null : who.id }),
                        )
                    : undefined
                }
              />
            ),
          )}
        </div>
      </div>

      {isAll && (
        <ul
          aria-label="표시 안내"
          className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-small text-sub"
        >
          {LEGEND.map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <StatusDot status={status} />
              {DOT_STATUS_LABEL[status]}
            </li>
          ))}
        </ul>
      )}
      <p className="text-small text-sub">달성률은 오늘까지 나간 숙제로 계산해요.</p>
    </PageShell>
  );
}
