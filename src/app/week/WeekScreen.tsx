"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink, LinkButton } from "@/components/Button";
import { DayCard } from "@/components/DayCard";
import { KindBadge } from "@/components/KindBadge";
import { Notice, Toast } from "@/components/Message";
import { PageShell } from "@/components/PageShell";
import { Stat } from "@/components/Stat";
import { StatusDot } from "@/components/StatusDot";
import { WeekPicker } from "@/components/WeekPicker";
import { useSampleStore } from "@/lib/sample-store";
import type { User } from "@/lib/types";
import { linkTo } from "@/lib/viewer";
import { otherWeeksAwaiting, weeklyCards, weeklySummary } from "@/lib/weekly";

const TOAST_MS = 2600;

export function WeekScreen({
  viewer,
  today,
  query,
  initialWeek,
}: {
  viewer: User;
  today: string;
  query: string;
  initialWeek: number;
}) {
  const router = useRouter();
  const { users, weeks, homework, submissions, comments, flash, setFlash } = useSampleStore();
  const [week, setWeek] = useState(initialWeek);

  // 기록을 올리고 넘어오면 안내를 잠깐 보여준다.
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [flash, setFlash]);

  function changeWeek(next: number) {
    setWeek(next);
    // 상세에서 돌아와도 같은 주차가 보이게 주소에 남긴다.
    router.replace(linkTo("/week", query, { week: next }), { scroll: false });
  }

  const data = { viewer, users, homework, week, submissions, comments, today };
  const cards = weeklyCards(data);
  const summary = weeklySummary(data);
  const others = viewer.role === "coach" ? otherWeeksAwaiting(data) : [];
  const goal = weeks.find((w) => w.week === week)?.goal;
  const registeredWeeks = [...new Set(homework.map((h) => h.week))];

  return (
    <PageShell
      role={viewer.role}
      activeTab="week"
      query={query}
      header={
        <>
          <h1 className="sr-only">위클리</h1>
          <p className="flex min-h-11 items-center text-small text-sub">
            <span className="num text-title">RB-NEO</span>&nbsp;· 오사카 마라톤 2027
          </p>
          <div className="mt-0.5 flex items-end justify-between">
            <div className="-ml-3">
              <WeekPicker week={week} registeredWeeks={registeredWeeks} onChange={changeWeek} />
            </div>
            <Stat value={summary.value} label={summary.label} />
          </div>
        </>
      }
    >
      {others.length > 0 && (
        <Notice
          action={
            <span className="flex flex-wrap justify-end">
              {others.map((o) => (
                <LinkButton key={o.week} onClick={() => changeWeek(o.week)}>
                  {o.week}주차 {o.count}
                </LinkButton>
              ))}
            </span>
          }
        >
          다른 주에도 코멘트 대기가 있어요
        </Notice>
      )}

      {cards.length > 0 ? (
        <div className="flex flex-col gap-2">
          {cards.map((card) => (
            <DayCard
              key={card.homeworkId}
              href={linkTo(`/week/${card.homeworkId}`, query)}
              dayName={card.dayName}
              dayNumber={card.dayNumber}
              title={card.title}
              badge={card.badge && <KindBadge kind={card.badge} />}
              aside={card.status}
              asideTone={card.statusTone}
              sub={card.sub}
              tone={card.tone}
            >
              {card.dots && (
                <span className="mt-2 flex gap-1.5">
                  {card.dots.map((dot) => (
                    <StatusDot
                      key={dot.userId}
                      status={dot.status}
                      color={dot.color}
                      name={dot.name}
                      size="l"
                    />
                  ))}
                </span>
              )}
            </DayCard>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="mb-4 text-sub">아직 등록된 숙제가 없어요.</p>
          {viewer.role === "coach" && (
            <ButtonLink href={linkTo("/homework", query)}>숙제 등록하기</ButtonLink>
          )}
        </div>
      )}

      {cards.length > 0 && goal && (
        <section className="px-1 pt-2.5">
          <h2 className="mb-1.5 text-title font-bold">이번 주 훈련 목적</h2>
          <p className="text-memo whitespace-pre-line">{goal}</p>
        </section>
      )}

      <Toast message={flash} />
    </PageShell>
  );
}
