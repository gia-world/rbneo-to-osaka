"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ButtonLink, LinkButton } from "@/components/Button";
import { DayCard } from "@/components/DayCard";
import { KindBadge } from "@/components/KindBadge";
import { FlashToast } from "@/components/FlashToast";
import { MemberLegend } from "@/components/MemberLegend";
import { Notice } from "@/components/Message";
import { NewDot } from "@/components/NewDot";
import { PageShell } from "@/components/PageShell";
import { Stat } from "@/components/Stat";
import { StatusDot } from "@/components/StatusDot";
import { WeekPicker } from "@/components/WeekPicker";
import { useClassStore } from "@/lib/class-store";
import type { User } from "@/lib/types";
import { READ_ONLY_NOTICE, seasonMode } from "@/lib/season";
import { linkTo } from "@/lib/viewer";
import {
  memberLegend,
  otherWeeksAwaiting,
  weeklyCards,
  weeklyRateNote,
  weeklySummary,
} from "@/lib/weekly";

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
  const { settings, users, weeks, homework, submissions, comments, seenComments } = useClassStore();
  const [week, setWeek] = useState(initialWeek);

  function changeWeek(next: number) {
    setWeek(next);
    // 상세에서 돌아와도 같은 주차가 보이게 주소에 남긴다.
    router.replace(linkTo("/week", query, { week: next }), { scroll: false });
  }

  const data = {
    viewer,
    users,
    homework,
    week,
    submissions,
    comments,
    today,
    seen: seenComments,
    startWeek: settings.achievementStartWeek,
  };
  const cards = weeklyCards(data);
  const summary = weeklySummary(data);
  const rateNote = weeklyRateNote(data);
  const others = viewer.role === "coach" ? otherWeeksAwaiting(data) : [];
  const goal = weeks.find((w) => w.week === week)?.goal;
  const registeredWeeks = [...new Set(homework.map((h) => h.week))];

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab="week"
      query={query}
      header={
        <>
          <h1 className="sr-only">위클리</h1>
          <p className="flex min-h-11 items-center text-small text-sub">
            <span className="num text-title">{settings.className}</span>&nbsp;· 오사카 마라톤 2027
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
      {seasonMode(today, settings.readOnlyFrom) === "readOnly" && (
        <Notice>{READ_ONLY_NOTICE.week}</Notice>
      )}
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
          {rateNote && <p className="mx-1 text-small text-sub">{rateNote}</p>}
          <MemberLegend members={memberLegend(users)} />
          {cards.map((card) => (
            <DayCard
              key={card.homeworkId}
              href={linkTo(`/week/${card.homeworkId}`, query)}
              dayName={card.dayName}
              dayNumber={card.dayNumber}
              title={card.title}
              badge={card.badge && <KindBadge kind={card.badge} />}
              aside={
                (card.status || card.isNew) && (
                  // 새 코치 코멘트 점은 상태 글자 옆에 둔다.
                  <span className="flex items-center gap-1.5">
                    {card.status}
                    {card.isNew && <NewDot />}
                  </span>
                )
              }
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
          {viewer.role === "coach" && seasonMode(today, settings.readOnlyFrom) === "open" && (
            <ButtonLink href={linkTo("/homework", query, { week })}>숙제 등록하기</ButtonLink>
          )}
        </div>
      )}

      {cards.length > 0 && goal && (
        <section className="px-1 pt-2.5">
          <h2 className="mb-1.5 text-title font-bold">이번 주 훈련 목적</h2>
          <p className="text-memo whitespace-pre-line">{goal}</p>
        </section>
      )}

      <FlashToast />
    </PageShell>
  );
}
