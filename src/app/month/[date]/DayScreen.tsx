"use client";

import { useEffect } from "react";
import { BackLink } from "@/components/BackLink";
import { TextLink } from "@/components/Button";
import { FlashToast } from "@/components/FlashToast";
import { Notice } from "@/components/Message";
import { PageShell } from "@/components/PageShell";
import { RecordFeed } from "@/components/RecordFeed";
import { feedRecord, longDate } from "@/lib/detail";
import { dayHeading, dayRecords, isMonth, movedText } from "@/lib/monthly";
import { coachCommentsToSee } from "@/lib/mine";
import { useClassStore } from "@/lib/class-store";
import { errorMessage } from "@/lib/db-errors";
import { useFlash } from "@/lib/flash";
import type { User } from "@/lib/types";
import { READ_ONLY_NOTICE, seasonMode } from "@/lib/season";
import { canDownloadPhotos, linkTo } from "@/lib/viewer";

export function DayScreen({
  date,
  who,
  from,
  viewer,
  today,
  query,
}: {
  date: string;
  /** "mine"이면 내 기록에서 왔다 (뒤로, 아래 메뉴) */
  from: "mine" | null;
  /** 있으면 그 멤버의 기록만 */
  who: string | null;
  viewer: User;
  today: string;
  query: string;
}) {
  const {
    users,
    homework,
    submissions,
    comments,
    addComment,
    deleteComment,
    markSeen,
    markRepliesSeen,
    settings,
  } = useClassStore();
  const { setFlash } = useFlash();
  const month = date.slice(0, 7);
  const person = users.find((u) => u.id === who && u.role === "member") ?? null;
  const tab = from === "mine" ? "mine" : "month";
  const back =
    from === "mine"
      ? linkTo("/mine", query)
      : linkTo("/month", query, { month: isMonth(month) ? month : null, who: person?.id ?? null });

  const isValid = isMonth(month) && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const day = dayRecords({
    date,
    who: person?.id ?? null,
    viewer,
    users,
    homework,
    submissions,
    comments,
  });
  const toSee = coachCommentsToSee(
    viewer,
    day.records.filter((r) => !r.moved).map((r) => r.submission.id),
    submissions,
    comments,
    users,
  ).join(",");
  // 코치가 열어 본 기록의 답글은 모두 읽음으로 바꾼다 (답글 알림).
  const openedByCoach =
    viewer.role === "coach"
      ? day.records
          .filter((r) => !r.moved)
          .map((r) => r.submission.id)
          .join(",")
      : "";
  useEffect(() => {
    if (isValid && openedByCoach) markRepliesSeen(openedByCoach.split(","));
  }, [isValid, openedByCoach, markRepliesSeen]);
  // 내 기록의 코치 코멘트를 열어 봤으니 새 코멘트 점을 지운다.
  useEffect(() => {
    if (isValid && toSee) markSeen(toSee.split(","));
  }, [isValid, toSee, markSeen]);

  if (!isValid) {
    return (
      <PageShell
        role={viewer.role}
        mode={seasonMode(today, settings.readOnlyFrom)}
        activeTab={tab}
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

  const byId = new Map(homework.map((h) => [h.id, h]));

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab={tab}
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
          <p className="mt-1 text-small text-sub">{dayHeading(day.homework, date)}</p>
        </>
      }
    >
      {seasonMode(today, settings.readOnlyFrom) === "readOnly" && (
        <Notice>{READ_ONLY_NOTICE.detail}</Notice>
      )}
      {day.records.length === 0 ? (
        <p className="py-6 text-center text-sub">아직 올라온 기록이 없어요.</p>
      ) : (
        <RecordFeed
          canDownloadPhotos={canDownloadPhotos(viewer.role)}
          records={day.records.map((r) => {
            const s = r.submission;
            const hw = s.homeworkId ? byId.get(s.homeworkId) : undefined;
            return {
              ...feedRecord(r, query),
              moved:
                r.moved && hw
                  ? {
                      text: movedText(s, hw),
                      href: linkTo(`/month/${s.runDate}`, query, { who: person?.id ?? null, from }),
                    }
                  : undefined,
            };
          })}
          onComment={async (id, body) => {
            try {
              await addComment(id, body);
              setFlash("코멘트를 남겼어요");
              return true;
            } catch (error) {
              setFlash(errorMessage(error));
              return false;
            }
          }}
          onDeleteComment={(id) => {
            deleteComment(id).then(
              () => setFlash("코멘트를 삭제했어요"),
              (error) => setFlash(errorMessage(error)),
            );
          }}
        />
      )}

      {day.others > 0 && (
        <div className="flex justify-center">
          <TextLink href={linkTo(`/month/${date}`, query, { who: null, from })}>
            이날 다른 멤버 기록 {day.others}개 보기
          </TextLink>
        </div>
      )}
      <FlashToast />
    </PageShell>
  );
}
