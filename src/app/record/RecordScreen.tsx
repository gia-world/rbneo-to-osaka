"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { BottomSheet } from "@/components/BottomSheet";
import { Button, LinkButton } from "@/components/Button";
import { CalendarSheet } from "@/components/CalendarSheet";
import { Chip, MarkedLegend } from "@/components/Chip";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { Input, Textarea } from "@/components/Field";
import { useLeaveGuard } from "@/components/LeaveGuard";
import { ErrorText } from "@/components/Message";
import { OptionList } from "@/components/OptionList";
import { PageShell } from "@/components/PageShell";
import { PhotoGroup } from "@/components/PhotoGroup";
import { RpePicker } from "@/components/RpePicker";
import { isDateString } from "@/lib/dates";
import { longDate } from "@/lib/detail";
import { FIRST_TRAINING_DATE, isFirstTraining } from "@/lib/homework";
import {
  NOT_HOMEWORK,
  PHOTO_LIMIT,
  recordFirstDate,
  checkRecord,
  defaultHomeworkId,
  homeworkChoices,
  homeworkOption,
  isDraftChanged,
  afterSaveHref,
  parseDistance,
  recordDays,
  recordToast,
  raceRecordNote,
  swapMessage,
  type HomeworkChoices,
  recordedDates,
  type RecordDraft,
} from "@/lib/record";
import { useClassStore, type DraftPhoto } from "@/lib/class-store";
import { errorMessage } from "@/lib/db-errors";
import { useFlash } from "@/lib/flash";
import type { Homework, Photo, Submission, User } from "@/lib/types";
import { seasonMode } from "@/lib/season";
import { linkTo } from "@/lib/viewer";
import { weekOf } from "@/lib/weeks";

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
  const { submissions, settings } = useClassStore();
  const editing = editId ? submissions.find((s) => s.id === editId) : undefined;
  const title = editId ? "기록 수정" : "기록 올리기";

  const message =
    seasonMode(today, settings.readOnlyFrom) !== "open"
      ? "이제 새 기록은 올릴 수 없어요."
      : viewer.role !== "member"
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
        mode={seasonMode(today, settings.readOnlyFrom)}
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
  const store = useClassStore();
  const { homework, submissions, settings } = store;
  const { setFlash } = useFlash();
  /** 화면의 사진 주소 → 새로 고른 파일이나 이미 올린 Storage 경로 */
  const photoSources = useRef(
    new Map<string, Omit<DraftPhoto, "kind" | "url">>(
      (editing?.photos ?? []).flatMap((p) =>
        p.url ? [[p.url, { path: p.path, thumbPath: p.thumbPath, thumbUrl: p.thumbUrl }]] : [],
      ),
    ),
  );
  const [isSaving, setIsSaving] = useState(false);
  const editingId = editing?.id ?? null;
  // 12월 6일 첫 훈련을 아직 올리지 않은 1주차 멤버는 12월 6일부터 고른다.
  const minDate = recordFirstDate(viewer, submissions, editingId);

  const [initial] = useState<RecordDraft>(() => {
    if (editing) {
      const urls = (kind: Photo["kind"]) =>
        editing.photos.filter((p) => p.kind === kind && p.url).map((p) => p.url!);
      return {
        runDate: editing.runDate,
        homeworkId: editing.homeworkId ?? NOT_HOMEWORK,
        recordPhotos: urls("record"),
        heartPhotos: urls("heart"),
        rpe: editing.rpe,
        distance: editing.distanceKm === null ? "" : String(editing.distanceKm),
        memo: editing.memo,
      };
    }
    const runDate = prefill.date && prefill.date >= minDate ? prefill.date : today;
    const choices = homeworkChoices({ userId: viewer.id, runDate, today, homework, submissions });
    return {
      runDate,
      homeworkId:
        runDate === FIRST_TRAINING_DATE
          ? NOT_HOMEWORK
          : allChoices(choices).some((hw) => hw.id === prefill.homeworkId)
            ? prefill.homeworkId!
            : defaultHomeworkId(choices.thisWeek, runDate),
      recordPhotos: [],
      heartPhotos: [],
      rpe: null,
      distance: "",
      memo: "",
    };
  });
  const [runDate, setRunDate] = useState(initial.runDate);
  /** undefined면 그날 숙제를 자동으로 고른다. 수정이나 상세에서 들어오면 처음부터 고른 상태. */
  const [pickedId, setPickedId] = useState<string | undefined>(
    editing || prefill.homeworkId ? initial.homeworkId : undefined,
  );
  const [recordPhotos, setRecordPhotos] = useState(initial.recordPhotos);
  const [heartPhotos, setHeartPhotos] = useState(initial.heartPhotos);
  const [rpe, setRpe] = useState(initial.rpe);
  const [distance, setDistance] = useState(initial.distance);
  const [memo, setMemo] = useState(initial.memo);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<"calendar" | "more" | "delete" | null>(null);
  // 이미 받아 둔 내 기록으로 점을 찍는다 (따로 읽지 않는다).
  const recorded = useMemo(() => recordedDates(submissions, viewer.id), [submissions, viewer.id]);

  const choices = homeworkChoices({
    userId: viewer.id,
    runDate,
    today,
    homework,
    submissions,
    editingId,
  });
  // 대회 기록 올리기: 대회(2월 28일에 뛴 기록만)와 개인 러닝만 고른다. 다른 주 숙제와 달력은 없다.
  // 12월 6일 첫 훈련 기록: 날짜와 숙제를 바꾸지 못하게 한다 (개인 러닝 그대로).
  const firstTraining = !!editing && isFirstTraining(editing);
  // 새로 12월 6일을 고르면 숙제를 고르지 않고 첫 훈련으로 올린다 (숙제 연결 없는 12월 6일 기록).
  const isFirstDay = !firstTraining && runDate === FIRST_TRAINING_DATE;
  const isRace = homework.some(
    (hw) => hw.kind === "race" && hw.id === (editing?.homeworkId ?? prefill.homeworkId),
  );
  const thisWeek = isRace ? choices.thisWeek.filter((hw) => hw.kind === "race") : choices.thisWeek;
  const all = isRace ? thisWeek : allChoices(choices);
  const selectedId = isFirstDay
    ? NOT_HOMEWORK
    : pickedId === NOT_HOMEWORK || all.some((hw) => hw.id === pickedId)
      ? pickedId!
      : defaultHomeworkId(thisWeek, runDate);
  const selected = all.find((hw) => hw.id === selectedId) ?? null;
  // "목록에 없나요?"에서 고른 다른 주 숙제는 원래 목록 맨 위에 고른 상태로 둔다.
  const fromOtherWeek = selected && !thisWeek.includes(selected) ? [selected] : [];

  const draft: RecordDraft = {
    runDate,
    homeworkId: selectedId,
    recordPhotos,
    heartPhotos,
    rpe,
    distance,
    memo,
  };
  useLeaveGuard(isDraftChanged(draft, initial));

  const option = (hw: Homework, showWeek = true) => ({
    ...homeworkOption(hw, runDate, showWeek),
    detail: swapMessage(hw, runDate),
  });

  function pickDate(date: string) {
    setRunDate(date);
    // 수정할 때는 고른 숙제를 그대로 두고, 그 날짜에 고를 수 없으면 기본값으로 바뀐다.
    if (!editing) setPickedId(undefined);
    setError("");
  }

  function addPhotos(files: File[], set: (update: (urls: string[]) => string[]) => void) {
    const urls = files.map((file) => {
      const url = URL.createObjectURL(file);
      photoSources.current.set(url, { file });
      return url;
    });
    set((list) => [...list, ...urls].slice(0, PHOTO_LIMIT));
    setError("");
  }

  function removePhoto(index: number, set: (update: (urls: string[]) => string[]) => void) {
    set((list) => {
      const url = list[index];
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
      return list.filter((_, i) => i !== index);
    });
  }

  /** 수정이면 원래 숙제 상세로, 새 기록이면 위클리로 돌아간다. */
  const backHref = editing?.homeworkId
    ? linkTo(`/week/${editing.homeworkId}`, query)
    : linkTo("/week", query);

  async function save() {
    if (isSaving) return;
    const photo = (kind: DraftPhoto["kind"]) => (url: string) => ({
      kind,
      url,
      ...photoSources.current.get(url),
    });
    setIsSaving(true);
    try {
      await store.saveRecord(editing?.id ?? null, {
        homeworkId: selected?.id ?? null,
        runDate,
        distanceKm: parseDistance(distance) ?? null,
        rpe,
        memo: memo.trim(),
        photos: [...recordPhotos.map(photo("record")), ...heartPhotos.map(photo("heart"))],
      });
    } catch (e) {
      setIsSaving(false);
      return setError(errorMessage(e));
    }
    setFlash(recordToast(selected, !!editing, isFirstDay));
    router.push(afterSaveHref({ editing: !!editing, homework: selected, runDate, query }));
  }

  async function remove() {
    try {
      await store.deleteSubmission(editing!.id);
    } catch (e) {
      setSheet(null);
      return setError(errorMessage(e));
    }
    setFlash("기록을 삭제했어요");
    router.push(linkTo("/mine", query));
  }

  function submit() {
    const check = checkRecord({
      hasRecordPhoto: recordPhotos.length > 0,
      isHomework: !!selected || isFirstDay,
      rpe,
      distanceText: distance,
    });
    if (check.result === "error") return setError(check.message);
    save();
  }

  const header = editing ? (
    <>
      <div className="flex items-center justify-between">
        <BackLink href={backHref} />
        <LinkButton tone="danger" onClick={() => setSheet("delete")}>
          삭제
        </LinkButton>
      </div>
      <h1 className="text-page font-bold">기록 수정</h1>
    </>
  ) : (
    <h1 className="text-page font-bold">기록 올리기</h1>
  );

  const otherWeekSections = [
    choices.lastWeek && {
      title: "지난주",
      group: choices.lastWeek,
      emptyText: "안 한 숙제가 없어요.",
    },
    choices.nextWeek && {
      title: "다음 주",
      group: choices.nextWeek,
      emptyText: choices.nextWeek.registered
        ? "안 한 숙제가 없어요."
        : "다음 주 숙제가 아직 없어요.",
    },
  ].filter((s) => !!s);

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab={editing ? "week" : "record"}
      query={query}
      header={header}
    >
      <div className="flex flex-col gap-4">
        {firstTraining ? (
          <div>
            <p className="field-label">언제 뛰었나요?</p>
            <p>{longDate(runDate)} · 첫 훈련</p>
            <p className="mt-1 text-small text-sub">첫 훈련 기록은 날짜와 숙제를 바꿀 수 없어요.</p>
          </div>
        ) : (
          <div role="group" aria-labelledby="run-date-label">
            <p id="run-date-label" className="field-label">
              언제 뛰었나요?
            </p>
            {isFirstDay ? (
              // 12월 6일은 1주차(12월 7일~) 요일 칸에 없어서, 고른 날짜를 글로 보여준다.
              <p>{longDate(runDate)} · 첫 훈련</p>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {recordDays(weekOf(runDate), today).map((day) => (
                  <Chip
                    key={day.date}
                    selected={day.date === runDate}
                    caption={day.dayName}
                    marked={recorded.has(day.date)}
                    disabled={day.isFuture || day.date < minDate}
                    onClick={() => pickDate(day.date)}
                  >
                    {day.dayNumber}
                  </Chip>
                ))}
              </div>
            )}
            {!isFirstDay &&
              recordDays(weekOf(runDate), today).some((day) => recorded.has(day.date)) && (
                <MarkedLegend className="mt-2" />
              )}
            {!isRace && (
              <LinkButton
                aria-haspopup="dialog"
                onClick={() => setSheet("calendar")}
                className="mt-0.5"
              >
                다른 날짜 고르기
              </LinkButton>
            )}
          </div>
        )}

        {isFirstDay && (
          <div>
            <p className="field-label">어떤 숙제인가요?</p>
            <p>첫 훈련</p>
            <p className="mt-1 text-small text-sub">12월 6일 기록은 첫 훈련 숙제로 올라가요.</p>
          </div>
        )}
        {!firstTraining && !isFirstDay && (
          <div>
            <OptionList
              label="어떤 숙제인가요?"
              options={[
                ...fromOtherWeek.map((hw) => option(hw)),
                ...thisWeek.map((hw) => option(hw)),
                { value: NOT_HOMEWORK, label: "숙제 아님 (개인 러닝)" },
              ]}
              value={selectedId}
              onChange={(value) => {
                setPickedId(value);
                setError("");
              }}
            />
            {isRace ? (
              <p className="mx-1 mt-1.5 text-small text-sub">{raceRecordNote(runDate)}</p>
            ) : (
              <LinkButton
                aria-haspopup="dialog"
                onClick={() => setSheet("more")}
                className="mt-0.5"
              >
                목록에 없나요?
              </LinkButton>
            )}
          </div>
        )}

        <fieldset>
          <legend className="field-label">캡처 사진</legend>
          <div className="flex flex-col gap-3.5">
            <PhotoGroup
              title="기록 캡처"
              hint="(필수)"
              photos={recordPhotos}
              limit={PHOTO_LIMIT}
              onAdd={(files) => addPhotos(files, setRecordPhotos)}
              onRemove={(i) => removePhoto(i, setRecordPhotos)}
            />
            <PhotoGroup
              title="상세 심박"
              hint="(선택)"
              photos={heartPhotos}
              limit={PHOTO_LIMIT}
              onAdd={(files) => addPhotos(files, setHeartPhotos)}
              onRemove={(i) => removePhoto(i, setHeartPhotos)}
            />
          </div>
        </fieldset>

        <RpePicker
          value={rpe}
          optional={!selected && !isFirstDay}
          onChange={(value) => {
            setRpe(value);
            setError("");
          }}
        />

        <Input
          label="거리 km (선택)"
          inputMode="decimal"
          placeholder="예: 5"
          value={distance}
          onChange={(e) => setDistance(e.target.value)}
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
          <Button full onClick={submit} disabled={isSaving}>
            {isSaving ? "저장하는 중" : editing ? "저장" : "올리기"}
          </Button>
        </div>

        {sheet === "calendar" && (
          <CalendarSheet
            value={runDate}
            min={minDate}
            max={today}
            note={
              minDate === FIRST_TRAINING_DATE
                ? "12월 6일 첫 훈련부터 오늘까지 고를 수 있어요."
                : "훈련이 시작된 12월 7일부터 오늘까지 고를 수 있어요."
            }
            marked={recorded}
            onClose={() => setSheet(null)}
            onPick={(date) => {
              pickDate(date);
              setSheet(null);
            }}
          />
        )}
        {sheet === "more" && (
          <BottomSheet title="다른 주 숙제" onClose={() => setSheet(null)}>
            <div className="flex flex-col gap-4">
              {otherWeekSections.map(({ title, group, emptyText }) =>
                group.items.length ? (
                  <OptionList
                    key={title}
                    label={title}
                    options={group.items.map((hw) => option(hw, false))}
                    value={selectedId}
                    onChange={(value) => {
                      setPickedId(value);
                      setError("");
                      setSheet(null);
                    }}
                  />
                ) : (
                  <section key={title}>
                    <h3 className="field-label">{title}</h3>
                    <p className="text-memo text-sub">{emptyText}</p>
                  </section>
                ),
              )}
            </div>
          </BottomSheet>
        )}
        {sheet === "delete" && (
          <ConfirmSheet
            title="이 기록을 삭제할까요?"
            body="사진, 메모, 코멘트가 함께 사라지고 되돌릴 수 없어요."
            confirmLabel="삭제"
            danger
            onClose={() => setSheet(null)}
            onConfirm={remove}
          />
        )}
      </div>
    </PageShell>
  );
}

/** 이번 주, 지난주, 다음 주에서 고를 수 있는 숙제 전부 */
function allChoices(choices: HomeworkChoices): Homework[] {
  return [
    ...choices.thisWeek,
    ...(choices.lastWeek?.items ?? []),
    ...(choices.nextWeek?.items ?? []),
  ];
}
