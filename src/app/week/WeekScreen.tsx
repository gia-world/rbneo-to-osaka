"use client";

import { useEffect, useState } from "react";
import { ButtonLink, TextLink } from "@/components/Button";
import { DayCard } from "@/components/DayCard";
import { Toast } from "@/components/Message";
import { PageShell } from "@/components/PageShell";
import { Stat } from "@/components/Stat";
import { StatusDot } from "@/components/StatusDot";
import { WeekPicker } from "@/components/WeekPicker";
import { useSampleStore } from "@/lib/sample-store";
import type { User } from "@/lib/types";
import { weeklyCards, weeklySummary } from "@/lib/weekly";
import { weekOf } from "@/lib/weeks";

const TOAST_MS = 2600;

export function WeekScreen({
  viewer,
  today,
  query,
}: {
  viewer: User;
  today: string;
  query: string;
}) {
  const { users, weeks, homework, submissions, comments, flash, setFlash } = useSampleStore();
  const [week, setWeek] = useState(() => weekOf(today));

  // 기록을 올리고 넘어오면 안내를 잠깐 보여준다.
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [flash, setFlash]);

  const data = {
    viewer,
    users,
    homework: homework.filter((h) => h.week === week),
    submissions,
    comments,
    today,
  };
  const cards = weeklyCards(data);
  const summary = weeklySummary(data);
  const goal = weeks.find((w) => w.week === week)?.goal;
  const registeredWeeks = [...new Set(homework.map((h) => h.week))];
  const homeworkHref = `/homework${query}`;

  return (
    <PageShell
      role={viewer.role}
      activeTab="week"
      query={query}
      header={
        <>
          <h1 className="sr-only">위클리</h1>
          <div className="flex min-h-11 items-center justify-between">
            <p className="text-small text-sub">
              <span className="num text-title">RB-NEO</span> · 오사카 마라톤 2027
            </p>
            {viewer.role === "member" && <TextLink href={homeworkHref}>숙제 관리</TextLink>}
          </div>
          <div className="mt-0.5 flex items-end justify-between">
            <div className="-ml-3">
              <WeekPicker week={week} registeredWeeks={registeredWeeks} onChange={setWeek} />
            </div>
            <Stat value={summary.value} label={summary.label} />
          </div>
        </>
      }
    >
      {cards.length > 0 ? (
        <div className="flex flex-col gap-2">
          {cards.map((card) => (
            <DayCard
              key={card.homeworkId}
              href={`/week/${card.homeworkId}${query}`}
              dayName={card.dayName}
              dayNumber={card.dayNumber}
              title={card.title}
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
          {viewer.role !== "staff" && <ButtonLink href={homeworkHref}>숙제 등록하기</ButtonLink>}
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
