"use client";

import { useEffect } from "react";
import { BackLink } from "@/components/BackLink";
import { ButtonLink, TextLink } from "@/components/Button";
import { FlashToast } from "@/components/FlashToast";
import { KindBadge } from "@/components/KindBadge";
import { Notice } from "@/components/Message";
import { PageShell } from "@/components/PageShell";
import { RecordFeed } from "@/components/RecordFeed";
import { certifyLabel, feedRecord, homeworkDetail, homeworkSubtitle, longDate } from "@/lib/detail";
import { coachCommentsToSee } from "@/lib/mine";
import { useClassStore } from "@/lib/class-store";
import { errorMessage } from "@/lib/db-errors";
import { useFlash } from "@/lib/flash";
import { dayIndex } from "@/lib/dates";
import type { Homework, User } from "@/lib/types";
import { READ_ONLY_NOTICE, seasonMode } from "@/lib/season";
import { canDownloadPhotos, linkTo } from "@/lib/viewer";

export function DetailScreen({
  homeworkId,
  viewer,
  today,
  query,
}: {
  homeworkId: string;
  viewer: User;
  today: string;
  query: string;
}) {
  const { homework: list, settings } = useClassStore();
  const homework = list.find((h) => h.id === homeworkId);
  if (!homework) {
    return (
      <PageShell
        role={viewer.role}
        mode={seasonMode(today, settings.readOnlyFrom)}
        activeTab="week"
        query={query}
        header={
          <>
            <BackLink href={linkTo("/week", query)} />
            <h1 className="text-page font-bold">숙제 상세</h1>
          </>
        }
      >
        <p className="py-12 text-center text-sub">숙제를 찾을 수 없어요.</p>
      </PageShell>
    );
  }
  return <HomeworkDetailView homework={homework} viewer={viewer} today={today} query={query} />;
}

function HomeworkDetailView({
  homework,
  viewer,
  today,
  query,
}: {
  homework: Homework;
  viewer: User;
  today: string;
  query: string;
}) {
  const {
    users,
    submissions,
    comments,
    addComment,
    deleteComment,
    markSeen,
    markRepliesSeen,
    settings,
  } = useClassStore();
  const { setFlash } = useFlash();
  const detail = homeworkDetail({ homework, viewer, users, submissions, comments, today });
  const isOpen = seasonMode(today, settings.readOnlyFrom) === "open";
  const toSee = coachCommentsToSee(
    viewer,
    detail.records.map((r) => r.submission.id),
    submissions,
    comments,
    users,
  ).join(",");
  // 코치가 열어 본 기록의 답글은 모두 읽음으로 바꾼다 (답글 알림).
  const openedByCoach =
    viewer.role === "coach" ? detail.records.map((r) => r.submission.id).join(",") : "";
  useEffect(() => {
    if (true && openedByCoach) markRepliesSeen(openedByCoach.split(","));
  }, [openedByCoach, markRepliesSeen]);
  // 내 기록의 코치 코멘트를 열어 봤으니 새 코멘트 점을 지운다.
  useEffect(() => {
    if (toSee) markSeen(toSee.split(","));
  }, [toSee, markSeen]);

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab="week"
      query={query}
      header={
        <>
          <div className="flex items-center justify-between">
            <BackLink href={linkTo("/week", query, { week: homework.week })} />
            {isOpen && viewer.role === "coach" && homework.kind !== "race" && (
              <TextLink
                href={linkTo("/homework", query, {
                  week: homework.week,
                  day: dayIndex(homework.date),
                  from: homework.id,
                })}
              >
                숙제 수정
              </TextLink>
            )}
          </div>
          <p className="flex items-center gap-1.5 text-small text-sub">
            {longDate(homework.date)}
            {homework.kind === "race" && <KindBadge kind="race" />}
          </p>
          <h1 className="text-page font-bold">{homework.title}</h1>
          {homeworkSubtitle(homework) && (
            <p className="mt-1 text-small whitespace-pre-line text-sub">
              {homeworkSubtitle(homework)}
            </p>
          )}
        </>
      }
    >
      {seasonMode(today, settings.readOnlyFrom) === "readOnly" && (
        <Notice>{READ_ONLY_NOTICE.detail}</Notice>
      )}
      {isOpen && detail.certifyDate && (
        <ButtonLink
          full
          href={linkTo("/record", query, { homework: homework.id, date: detail.certifyDate })}
        >
          {certifyLabel(homework)}
        </ButtonLink>
      )}

      {homework.kind === "rest" ? (
        <p className="py-6 text-center text-sub">쉬는 날이에요.</p>
      ) : detail.records.length === 0 ? (
        <p className="py-6 text-center text-sub">아직 올라온 기록이 없어요.</p>
      ) : (
        <RecordFeed
          canDownloadPhotos={canDownloadPhotos(viewer.role)}
          records={detail.records.map((r) => feedRecord(r, query))}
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

      <FlashToast />
    </PageShell>
  );
}
