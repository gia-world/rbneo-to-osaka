"use client";

import { useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Badge } from "@/components/Badge";
import { ButtonLink, TextLink } from "@/components/Button";
import { Comment, CommentForm } from "@/components/Comment";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { FlashToast } from "@/components/FlashToast";
import { KindBadge } from "@/components/KindBadge";
import { useLeaveGuard } from "@/components/LeaveGuard";
import { PageShell } from "@/components/PageShell";
import { PhotoTiles } from "@/components/PhotoTiles";
import { RecordCard, RecordMemo } from "@/components/RecordCard";
import { certifyLabel, homeworkDetail, longDate } from "@/lib/detail";
import { useSampleStore } from "@/lib/sample-store";
import { dayIndex } from "@/lib/dates";
import type { Homework, User } from "@/lib/types";
import { linkTo } from "@/lib/viewer";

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
  const homework = useSampleStore().homework.find((h) => h.id === homeworkId);
  if (!homework) {
    return (
      <PageShell
        role={viewer.role}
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
  const store = useSampleStore();
  const { users, submissions, comments, addComment, deleteComment, setFlash } = store;
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useLeaveGuard(Object.values(drafts).some((d) => d.trim()));

  const detail = homeworkDetail({ homework, viewer, users, submissions, comments, today });

  return (
    <PageShell
      role={viewer.role}
      activeTab="week"
      query={query}
      header={
        <>
          <div className="flex items-center justify-between">
            <BackLink href={linkTo("/week", query, { week: homework.week })} />
            {viewer.role === "coach" && homework.kind !== "race" && (
              <TextLink
                href={linkTo("/homework", query, {
                  week: homework.week,
                  day: dayIndex(homework.date),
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
          {homework.description && (
            <p className="mt-1 text-small whitespace-pre-line text-sub">{homework.description}</p>
          )}
        </>
      }
    >
      {detail.certifyDate && (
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
        detail.records.map((record) => {
          const s = record.submission;
          return (
            <RecordCard
              key={s.id}
              name={record.user.name}
              color={record.user.color!}
              note={record.note}
              rpe={s.rpe}
              badge={record.awaiting && <Badge>코멘트 대기</Badge>}
              editHref={record.canEdit ? linkTo("/record", query, { edit: s.id }) : undefined}
            >
              <PhotoTiles photos={record.photos} owner={record.user.name} />
              {s.memo && <RecordMemo>{s.memo}</RecordMemo>}
              {record.comments.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {record.comments.map((c) => (
                    <Comment
                      key={c.id}
                      author={c.author}
                      body={c.body}
                      onDelete={c.canDelete ? () => setDeletingId(c.id) : undefined}
                    />
                  ))}
                </div>
              )}
              <CommentForm
                label={`${record.user.name} 기록에 코멘트`}
                value={drafts[s.id] ?? ""}
                onChange={(value) => setDrafts({ ...drafts, [s.id]: value })}
                onSubmit={(body) => {
                  addComment(s.id, viewer.id, body);
                  setDrafts({ ...drafts, [s.id]: "" });
                  setFlash("코멘트를 남겼어요");
                }}
              />
            </RecordCard>
          );
        })
      )}

      {deletingId && (
        <ConfirmSheet
          title="코멘트를 삭제할까요?"
          body="삭제한 코멘트는 되돌릴 수 없어요."
          confirmLabel="삭제"
          danger
          onClose={() => setDeletingId(null)}
          onConfirm={() => {
            deleteComment(deletingId);
            setDeletingId(null);
            setFlash("코멘트를 삭제했어요");
          }}
        />
      )}
      <FlashToast />
    </PageShell>
  );
}
