"use client";

import { useState } from "react";
import { DayCard } from "@/components/DayCard";
import { PageShell } from "@/components/PageShell";
import { Segment } from "@/components/Segment";
import { StatRow } from "@/components/StatRow";
import { mineView, type MineFilter } from "@/lib/mine";
import { useClassStore } from "@/lib/class-store";
import type { User } from "@/lib/types";
import { seasonMode } from "@/lib/season";
import { linkTo } from "@/lib/viewer";
import { formatRpe } from "@/lib/record";

const FILTERS: readonly { value: MineFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "homework", label: "숙제" },
  { value: "personal", label: "개인 러닝" },
];

export function MineScreen({
  viewer,
  today,
  query,
}: {
  viewer: User;
  today: string;
  query: string;
}) {
  const { settings, users, homework, submissions, comments, seenComments } = useClassStore();
  const [filter, setFilter] = useState<MineFilter>("all");

  const header = <h1 className="text-page font-bold">내 기록</h1>;

  if (viewer.role !== "member") {
    return (
      <PageShell
        role={viewer.role}
        mode={seasonMode(today, settings.readOnlyFrom)}
        query={query}
        header={header}
      >
        <p className="py-12 text-center text-sub">내 기록은 멤버만 볼 수 있어요.</p>
      </PageShell>
    );
  }

  const view = mineView({
    viewer,
    users,
    homework,
    submissions,
    comments,
    today,
    filter,
    seen: seenComments,
    startWeek: settings.achievementStartWeek,
  });

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab="mine"
      query={query}
      header={header}
    >
      <StatRow
        items={[
          { value: view.rate, label: "숙제 달성률" },
          { value: view.count, label: "올린 기록" },
          { value: view.averageRpe, label: "평균 RPE" },
        ]}
      />
      <Segment label="기록 종류" options={FILTERS} value={filter} onChange={setFilter} />

      {view.groups.length === 0 && (
        <p className="py-12 text-center text-sub">아직 올린 기록이 없어요.</p>
      )}
      {view.groups.map((group) => (
        <section key={group.week} className="flex flex-col gap-2">
          <h2 className="mx-1 mt-1 text-small font-semibold text-sub">
            <span className="num text-title text-ink">{group.title}</span> · {group.range}
          </h2>
          {group.cards.map((card) => (
            <DayCard
              key={card.submission.id}
              href={linkTo(`/month/${card.submission.runDate}`, query, {
                who: viewer.id,
                from: "mine",
              })}
              dayName={card.dayName}
              dayNumber={card.dayNumber}
              title={card.title}
              isNew={card.isNew}
              aside={
                card.submission.rpe !== null && (
                  <span className="num text-[1.25rem]">RPE {formatRpe(card.submission.rpe)}</span>
                )
              }
              sub={card.kind}
            >
              {card.submission.memo && (
                // 카드 전체가 링크라서 p 대신 span으로 둔다.
                <span className="mt-1.5 block text-memo whitespace-pre-line [overflow-wrap:anywhere]">
                  {card.submission.memo}
                </span>
              )}
              {card.coachComment && (
                <span className="mt-2 block rounded-inner bg-soft px-3 py-2.5 text-memo">
                  <b>코치님</b> {card.coachComment}
                </span>
              )}
            </DayCard>
          ))}
        </section>
      ))}
    </PageShell>
  );
}
