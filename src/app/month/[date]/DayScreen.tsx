"use client";

import { BackLink } from "@/components/BackLink";
import { TextLink } from "@/components/Button";
import { FlashToast } from "@/components/FlashToast";
import { PageShell } from "@/components/PageShell";
import { RecordFeed } from "@/components/RecordFeed";
import { feedRecord, longDate } from "@/lib/detail";
import { dayHeading, dayRecords, isMonth, movedText } from "@/lib/monthly";
import { useSampleStore } from "@/lib/sample-store";
import type { User } from "@/lib/types";
import { linkTo } from "@/lib/viewer";

export function DayScreen({
  date,
  who,
  viewer,
  query,
}: {
  date: string;
  /** 있으면 그 멤버의 기록만 */
  who: string | null;
  viewer: User;
  query: string;
}) {
  const { users, homework, submissions, comments, addComment, deleteComment, setFlash } =
    useSampleStore();
  const month = date.slice(0, 7);
  const person = users.find((u) => u.id === who && u.role === "member") ?? null;
  const back = linkTo("/month", query, {
    month: isMonth(month) ? month : null,
    who: person?.id ?? null,
  });

  if (!isMonth(month) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return (
      <PageShell
        role={viewer.role}
        activeTab="month"
        query={query}
        header={
          <>
            <BackLink href={back} />
            <h1 className="text-page font-bold">이날의 기록</h1>
          </>
        }
      >
        <p className="py-12 text-center text-sub">훈련 기간이 아닌 날이에요.</p>
      </PageShell>
    );
  }

  const day = dayRecords({
    date,
    who: person?.id ?? null,
    viewer,
    users,
    homework,
    submissions,
    comments,
  });
  const byId = new Map(homework.map((h) => [h.id, h]));

  return (
    <PageShell
      role={viewer.role}
      activeTab="month"
      query={query}
      header={
        <>
          <BackLink href={back} />
          <p className="text-small text-sub">{longDate(date)}</p>
          <h1 className="text-page font-bold">
            {!person
              ? "이날의 기록"
              : person.id === viewer.id
                ? "내 기록"
                : `${person.name}의 기록`}
          </h1>
          <p className="mt-1 text-small text-sub">{dayHeading(day.homework)}</p>
        </>
      }
    >
      {day.records.length === 0 ? (
        <p className="py-6 text-center text-sub">아직 올라온 기록이 없어요.</p>
      ) : (
        <RecordFeed
          records={day.records.map((r) => {
            const s = r.submission;
            const hw = s.homeworkId ? byId.get(s.homeworkId) : undefined;
            return {
              ...feedRecord(r, query),
              moved:
                r.moved && hw
                  ? {
                      text: movedText(s, hw),
                      href: linkTo(`/month/${s.runDate}`, query, { who: person?.id ?? null }),
                    }
                  : undefined,
            };
          })}
          onComment={(id, body) => {
            addComment(id, viewer.id, body);
            setFlash("코멘트를 남겼어요");
          }}
          onDeleteComment={(id) => {
            deleteComment(id);
            setFlash("코멘트를 삭제했어요");
          }}
        />
      )}

      {day.others > 0 && (
        <div className="flex justify-center">
          <TextLink href={linkTo(`/month/${date}`, query, { who: null })}>
            이날 다른 멤버 기록 {day.others}개 보기
          </TextLink>
        </div>
      )}
      <FlashToast />
    </PageShell>
  );
}
