"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Button, LinkButton } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { Input, Textarea } from "@/components/Field";
import { useLeaveGuard } from "@/components/LeaveGuard";
import { ErrorText, Notice } from "@/components/Message";
import { OptionList, type OptionSection } from "@/components/OptionList";
import { PageShell } from "@/components/PageShell";
import { PhotoSlot } from "@/components/PhotoSlot";
import { RpePicker } from "@/components/RpePicker";
import { WeekStepper } from "@/components/WeekStepper";
import {
  NOT_HOMEWORK,
  checkRecord,
  defaultHomeworkId,
  homeworkChoices,
  homeworkOption,
  isDraftChanged,
  parseDistance,
  recordDays,
  recordToast,
  recordWeekLimits,
  swapMessage,
  type RecordDraft,
} from "@/lib/record";
import { useSampleStore } from "@/lib/sample-store";
import type { Homework, Photo, Submission, User } from "@/lib/types";
import { isDateString } from "@/lib/dates";
import { linkTo } from "@/lib/viewer";
import { weekOf, weekRange } from "@/lib/weeks";

export function RecordScreen({
  viewer,
  today,
  query,
  editId,
  homeworkId,
  date,
}: {
  viewer: User;
  today: string;
  query: string;
  /** 고칠 기록 (?edit=) */
  editId: string | null;
  /** 숙제 상세의 "이 숙제 인증하기"로 들어왔을 때 (?homework=, ?date=) */
  homeworkId: string | null;
  date: string | null;
}) {
  const { submissions } = useSampleStore();
  const editing = editId ? submissions.find((s) => s.id === editId) : undefined;
  const title = editId ? "기록 수정" : "기록 올리기";

  const message =
    viewer.role !== "member"
      ? "기록은 멤버만 올릴 수 있어요."
      : editId && !editing
        ? "기록을 찾을 수 없어요. 이미 삭제했을 수 있어요."
        : editing && editing.userId !== viewer.id
          ? "내 기록만 고칠 수 있어요."
          : null;

  if (message) {
    return (
      <PageShell
        role={viewer.role}
        query={query}
        header={<h1 className="text-page font-bold">{title}</h1>}
      >
        <p className="py-12 text-center text-sub">{message}</p>
      </PageShell>
    );
  }

  return (
    <RecordForm
      // 다른 기록으로 바뀌면 처음부터 다시 채운다.
      key={editing?.id ?? "new"}
      viewer={viewer}
      today={today}
      query={query}
      editing={editing ?? null}
      prefill={{ homeworkId, date: isDateString(date) && date <= today ? date : null }}
    />
  );
}

function RecordForm({
  viewer,
  today,
  query,
  editing,
  prefill,
}: {
  viewer: User;
  today: string;
  query: string;
  editing: Submission | null;
  prefill: { homeworkId: string | null; date: string | null };
}) {
  const router = useRouter();
  const store = useSampleStore();
  const { homework, submissions, setFlash } = store;
  const heartInput = useRef<HTMLInputElement>(null);
  const limits = recordWeekLimits(today);
  const editingId = editing?.id ?? null;

  const [initial] = useState<RecordDraft>(() => {
    if (editing) {
      const photo = (kind: Photo["kind"]) =>
        editing.photos.find((p) => p.kind === kind)?.url ?? null;
      return {
        runDate: editing.runDate,
        homeworkId: editing.homeworkId ?? NOT_HOMEWORK,
        recordPhoto: photo("record"),
        heartPhoto: photo("heart"),
        rpe: editing.rpe,
        distance: editing.distanceKm === null ? "" : String(editing.distanceKm),
        memo: editing.memo,
      };
    }
    const runDate = prefill.date ?? today;
    const choices = homeworkChoices({
      userId: viewer.id,
      runDate,
      today,
      homework,
      submissions,
      editingId,
    });
    const listed = [
      ...choices.thisWeek,
      ...(choices.lastWeek?.items ?? []),
      ...(choices.nextWeek?.items ?? []),
    ];
    return {
      runDate,
      homeworkId: listed.some((hw) => hw.id === prefill.homeworkId)
        ? prefill.homeworkId!
        : defaultHomeworkId(choices.thisWeek, runDate),
      recordPhoto: null,
      heartPhoto: null,
      rpe: null,
      distance: "",
      memo: "",
    };
  });
  const [viewWeek, setViewWeek] = useState(() => weekOf(initial.runDate));
  const [runDate, setRunDate] = useState(initial.runDate);
  /** undefined면 그날 숙제를 자동으로 고른다. 수정이나 인증하기로 들어오면 처음부터 고른 상태. */
  const [pickedId, setPickedId] = useState<string | undefined>(
    editing || prefill.homeworkId ? initial.homeworkId : undefined,
  );
  const [recordPhoto, setRecordPhoto] = useState(initial.recordPhoto);
  const [heartPhoto, setHeartPhoto] = useState(initial.heartPhoto);
  const [rpe, setRpe] = useState(initial.rpe);
  const [distance, setDistance] = useState(initial.distance);
  const [memo, setMemo] = useState(initial.memo);
  const [error, setError] = useState("");
  const [nudged, setNudged] = useState(false);
  const [isConfirmingRest, setIsConfirmingRest] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const choices = homeworkChoices({
    userId: viewer.id,
    runDate,
    today,
    homework,
    submissions,
    editingId,
  });
  const all: Homework[] = [
    ...choices.thisWeek,
    ...(choices.lastWeek?.items ?? []),
    ...(choices.nextWeek?.items ?? []),
  ];
  const selectedId =
    pickedId === NOT_HOMEWORK || all.some((hw) => hw.id === pickedId)
      ? pickedId!
      : defaultHomeworkId(choices.thisWeek, runDate);
  const selected = all.find((hw) => hw.id === selectedId) ?? null;
  const swap = selected && swapMessage(selected, runDate, today);
  const showNudge = nudged && !heartPhoto;

  const draft: RecordDraft = {
    runDate,
    homeworkId: selectedId,
    recordPhoto,
    heartPhoto,
    rpe,
    distance,
    memo,
  };
  useLeaveGuard(isDraftChanged(draft, initial));

  const sections: OptionSection<string>[] = [];
  if (choices.lastWeek) {
    sections.push({
      title: "지난주",
      options: choices.lastWeek.items.map((hw) => homeworkOption(hw, runDate)),
      emptyText: "지난주에 남은 숙제가 없어요.",
    });
  }
  if (choices.nextWeek) {
    sections.push({
      title: "다음 주",
      options: choices.nextWeek.items.map((hw) => homeworkOption(hw, runDate)),
      emptyText: choices.nextWeek.registered
        ? "다음 주에 남은 숙제가 없어요."
        : "다음 주 숙제가 아직 없어요.",
    });
  }

  function pickPhoto(file: File, previous: string | null, set: (url: string) => void) {
    if (previous) URL.revokeObjectURL(previous);
    set(URL.createObjectURL(file));
  }

  /** 수정이면 원래 숙제 상세로, 새 기록이면 위클리로 돌아간다. */
  const backHref = editing?.homeworkId
    ? linkTo(`/week/${editing.homeworkId}`, query)
    : linkTo("/week", query);

  function save(status: Submission["status"]) {
    const photos: Photo[] = [];
    if (status === "done" && recordPhoto) photos.push({ kind: "record", url: recordPhoto });
    if (status === "done" && heartPhoto) photos.push({ kind: "heart", url: heartPhoto });
    const changes = {
      homeworkId: selected?.id ?? null,
      status,
      // 쉬어감은 그 숙제 날에 남긴다.
      runDate: status === "rest" && selected ? selected.date : runDate,
      distanceKm: selected ? null : (parseDistance(distance) ?? null),
      rpe: status === "rest" ? null : rpe,
      memo: memo.trim(),
      photos,
    };
    if (editing) store.updateSubmission(editing.id, changes);
    else store.saveSubmission({ userId: viewer.id, ...changes });
    setFlash(recordToast(selected, status, !!editing));
    router.push(
      editing && selected
        ? linkTo(`/week/${selected.id}`, query)
        : linkTo("/week", query, { week: weekOf(selected?.date ?? runDate) }),
    );
  }

  function remove() {
    store.deleteSubmission(editing!.id);
    setFlash("기록을 삭제했어요");
    router.push(backHref);
  }

  function submit() {
    const check = checkRecord({
      hasRecordPhoto: !!recordPhoto,
      hasHeartPhoto: !!heartPhoto,
      isHomework: !!selected,
      rpe,
      distanceText: distance,
      nudged,
    });
    if (check.result === "error") return setError(check.message);
    if (check.result === "nudge") {
      setError("");
      return setNudged(true);
    }
    save("done");
  }

  function rest() {
    if (recordPhoto || heartPhoto) setIsConfirmingRest(true);
    else save("rest");
  }

  const header = editing ? (
    <>
      <div className="flex items-center justify-between">
        <BackLink href={backHref} />
        <LinkButton tone="danger" onClick={() => setIsConfirmingDelete(true)}>
          삭제
        </LinkButton>
      </div>
      <h1 className="text-page font-bold">기록 수정</h1>
    </>
  ) : (
    <h1 className="text-page font-bold">기록 올리기</h1>
  );
  const canRest = !!selected && editing?.status !== "rest";

  return (
    <PageShell
      role={viewer.role}
      activeTab={editing ? "week" : "record"}
      query={query}
      header={header}
    >
      <div className="flex flex-col gap-4">
        <div role="group" aria-labelledby="run-date-label">
          <div className="flex items-center justify-between">
            <p id="run-date-label" className="font-bold">
              언제 뛰었나요?
            </p>
            <WeekStepper
              label={weekRange(viewWeek)}
              canPrev={viewWeek > limits.first}
              canNext={viewWeek < limits.last}
              onPrev={() => setViewWeek(viewWeek - 1)}
              onNext={() => setViewWeek(viewWeek + 1)}
            />
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {recordDays(viewWeek, today).map((day) => (
              <Chip
                key={day.date}
                selected={day.date === runDate}
                caption={day.dayName}
                disabled={day.isFuture}
                onClick={() => {
                  setRunDate(day.date);
                  // 수정할 때는 고른 숙제를 그대로 두고, 그 날짜에 고를 수 없으면 기본값으로 바뀐다.
                  if (!editing) setPickedId(undefined);
                  setError("");
                }}
              >
                {day.dayNumber}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <OptionList
            key={runDate}
            label="어떤 숙제인가요?"
            options={[
              ...choices.thisWeek.map((hw) => homeworkOption(hw, runDate)),
              { value: NOT_HOMEWORK, label: "숙제 아님" },
            ]}
            value={selectedId}
            onChange={(value) => {
              setPickedId(value);
              setError("");
            }}
            more={{ label: "목록에 없나요?", sections }}
          />
          {swap && <p className="mt-2 text-memo font-semibold text-accent">{swap}</p>}
        </div>

        <fieldset>
          <legend className="field-label">캡처 사진</legend>
          <div className="grid grid-cols-2 gap-2">
            <PhotoSlot
              title="기록 캡처"
              hint="가민 등 기록 화면"
              previewUrl={recordPhoto}
              onSelect={(file) => {
                pickPhoto(file, recordPhoto, setRecordPhoto);
                setError("");
              }}
            />
            <PhotoSlot
              title="상세 심박"
              hint="올리면 더 좋아요"
              previewUrl={heartPhoto}
              inputRef={heartInput}
              onSelect={(file) => pickPhoto(file, heartPhoto, setHeartPhoto)}
            />
          </div>
        </fieldset>

        {!selected && (
          <Input
            label="거리 km (선택)"
            inputMode="decimal"
            placeholder="예: 5"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
          />
        )}

        <RpePicker
          value={rpe}
          onChange={(value) => {
            setRpe(value);
            setError("");
          }}
        />

        <Textarea
          label="메모 (선택)"
          rows={2}
          placeholder="코치님에게 전할 내용이 있으면 적어주세요"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />

        <div className="flex flex-col gap-2">
          {error && <ErrorText>{error}</ErrorText>}
          {showNudge && (
            <Notice
              action={
                <LinkButton onClick={() => heartInput.current?.click()}>심박 추가</LinkButton>
              }
            >
              코치님이 심박도 보고 싶어 하세요.
            </Notice>
          )}
          <Button full onClick={submit}>
            {showNudge
              ? editing
                ? "심박 없이 저장"
                : "심박 없이 올리기"
              : editing
                ? "저장"
                : "올리기"}
          </Button>
          {canRest && (
            <Button full variant="text" onClick={rest}>
              {editing ? "부상·컨디션으로 쉬어감으로 바꾸기" : "부상·컨디션으로 이번엔 쉬어갈게요"}
            </Button>
          )}
        </div>

        {isConfirmingRest && (
          <ConfirmSheet
            title={editing ? "쉬어감으로 바꿀까요?" : "쉬어감으로 올릴까요?"}
            body={
              editing
                ? "사진은 빠지고 메모와 코멘트는 남아요."
                : "고른 사진은 올라가지 않고 빠져요."
            }
            confirmLabel={editing ? "바꾸기" : "쉬어갈게요"}
            onClose={() => setIsConfirmingRest(false)}
            onConfirm={() => save("rest")}
          />
        )}
        {isConfirmingDelete && (
          <ConfirmSheet
            title="이 기록을 삭제할까요?"
            body="사진, 메모, 코멘트가 함께 사라지고 되돌릴 수 없어요."
            confirmLabel="삭제"
            danger
            onClose={() => setIsConfirmingDelete(false)}
            onConfirm={remove}
          />
        )}
      </div>
    </PageShell>
  );
}
