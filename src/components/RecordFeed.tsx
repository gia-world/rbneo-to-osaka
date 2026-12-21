"use client";

import { useState } from "react";
import type { CommentAuthor, MemberColor, Photo } from "@/lib/types";
import { Badge } from "./Badge";
import { Comment, CommentForm } from "./Comment";
import { ConfirmSheet } from "./ConfirmSheet";
import { AppLink, useLeaveGuard } from "./LeaveGuard";
import { PhotoTiles } from "./PhotoTiles";
import { RecordCard, RecordMemo } from "./RecordCard";
import { useIsReadOnly } from "./Season";

export type FeedRecord = {
  id: string;
  name: string;
  color: MemberColor;
  /** 뛴 날짜 (사진 크게 보기와 저장 파일 이름) */
  runDate: string;
  /** "수요일에 완료", "화 숙제 대체" */
  note: string;
  rpe: number | null;
  memo: string;
  photos: Photo[];
  comments: { id: string; author: CommentAuthor; body: string; canDelete: boolean }[];
  awaiting: boolean;
  editHref?: string;
  /** 다른 날에 한 기록: 줄여서 보여주고 그날로 가는 링크만 둔다. */
  moved?: { text: string; href: string };
};

/**
 * 기록 카드 목록과 코멘트 (숙제 상세, 먼슬리 날짜).
 * 코멘트를 쓰는 중이면 다른 화면으로 넘어가기 전에 묻는다.
 */
export function RecordFeed({
  records,
  onComment,
  onDeleteComment,
  canDownloadPhotos = false,
}: {
  records: readonly FeedRecord[];
  canDownloadPhotos?: boolean;
  /** 저장하지 못하면 false. 쓰던 코멘트를 칸에 되돌린다. */
  onComment: (recordId: string, body: string) => Promise<boolean>;
  onDeleteComment: (commentId: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // 보기 전용이면 기록 수정만 숨기고, 코멘트는 계속 쓰고 지울 수 있다.
  const readOnly = useIsReadOnly();

  useLeaveGuard(Object.values(drafts).some((d) => d.trim()));

  return (
    <>
      {records.map((record) =>
        record.moved ? (
          <RecordCard key={record.id} name={record.name} color={record.color} rpe={null}>
            <AppLink
              href={record.moved.href}
              className="flex min-h-12 items-center justify-between rounded-control bg-soft px-3.5 font-semibold"
            >
              <span>{record.moved.text}</span>
              <span className="text-small text-accent">기록 보기</span>
            </AppLink>
          </RecordCard>
        ) : (
          <RecordCard
            key={record.id}
            name={record.name}
            color={record.color}
            note={record.note}
            rpe={record.rpe}
            badge={record.awaiting && <Badge>코멘트 대기</Badge>}
            editHref={readOnly ? undefined : record.editHref}
          >
            <PhotoTiles
              photos={record.photos}
              owner={record.name}
              runDate={record.runDate}
              canDownload={canDownloadPhotos}
            />
            {record.memo && <RecordMemo>{record.memo}</RecordMemo>}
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
              label={`${record.name} 기록에 코멘트`}
              value={drafts[record.id] ?? ""}
              onChange={(value) => setDrafts({ ...drafts, [record.id]: value })}
              onSubmit={async (body) => {
                setDrafts((d) => ({ ...d, [record.id]: "" }));
                if (!(await onComment(record.id, body))) {
                  setDrafts((d) => ({ ...d, [record.id]: d[record.id] || body }));
                }
              }}
            />
          </RecordCard>
        ),
      )}

      {deletingId && (
        <ConfirmSheet
          title="코멘트를 삭제할까요?"
          body="삭제한 코멘트는 되돌릴 수 없어요."
          confirmLabel="삭제"
          danger
          onClose={() => setDeletingId(null)}
          onConfirm={() => {
            onDeleteComment(deletingId);
            setDeletingId(null);
          }}
        />
      )}
    </>
  );
}
