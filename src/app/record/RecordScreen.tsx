"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
import { linkTo } from "@/lib/viewer";
import { weekOf, weekRange } from "@/lib/weeks";

export function RecordScreen({
  viewer,
  today,
  query,
}: {
  viewer: User;
  today: string;
  query: string;
}) {
  const header = <h1 className="text-page font-bold">기록 올리기</h1>;

  if (viewer.role !== "member") {
    return (
      <PageShell role={viewer.role} query={query} header={header}>
        <p className="py-12 text-center text-sub">기록은 멤버만 올릴 수 있어요.</p>
      </PageShell>
    );
  }

  return (
    <PageShell role={viewer.role} activeTab="record" query={query} header={header}>
      <RecordForm viewer={viewer} today={today} query={query} />
    </PageShell>
  );
}

function RecordForm({ viewer, today, query }: { viewer: User; today: string; query: string }) {
  const router = useRouter();
  const { homework, submissions, saveSubmission, setFlash } = useSampleStore();
  const heartInput = useRef<HTMLInputElement>(null);
  const limits = recordWeekLimits(today);

  const [initial] = useState<RecordDraft>(() => ({
    runDate: today,
    homeworkId: defaultHomeworkId(
      homeworkChoices({ userId: viewer.id, runDate: today, today, homework, submissions }).thisWeek,
      today,
    ),
    recordPhoto: null,
    heartPhoto: null,
    rpe: null,
    distance: "",
    memo: "",
  }));
  const [viewWeek, setViewWeek] = useState(() => weekOf(initial.runDate));
  const [runDate, setRunDate] = useState(initial.runDate);
  /** 직접 고르기 전에는 undefined: 그날 숙제를 자동으로 고른다. */
  const [pickedId, setPickedId] = useState<string>();
  const [recordPhoto, setRecordPhoto] = useState(initial.recordPhoto);
  const [heartPhoto, setHeartPhoto] = useState(initial.heartPhoto);
  const [rpe, setRpe] = useState(initial.rpe);
  const [distance, setDistance] = useState(initial.distance);
  const [memo, setMemo] = useState(initial.memo);
  const [error, setError] = useState("");
  const [nudged, setNudged] = useState(false);
  const [isConfirmingRest, setIsConfirmingRest] = useState(false);

  const choices = homeworkChoices({ userId: viewer.id, runDate, today, homework, submissions });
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

  function save(status: Submission["status"]) {
    const photos: Photo[] = [];
    if (status === "done" && recordPhoto) photos.push({ kind: "record", url: recordPhoto });
    if (status === "done" && heartPhoto) photos.push({ kind: "heart", url: heartPhoto });
    saveSubmission({
      userId: viewer.id,
      homeworkId: selected?.id ?? null,
      status,
      // 쉬어감은 그 숙제 날에 남긴다.
      runDate: status === "rest" && selected ? selected.date : runDate,
      distanceKm: selected ? null : (parseDistance(distance) ?? null),
      rpe: status === "rest" ? null : rpe,
      memo: memo.trim(),
      photos,
    });
    setFlash(recordToast(selected, status));
    router.push(linkTo("/week", query, { week: weekOf(selected?.date ?? runDate) }));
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

  return (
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
                setPickedId(undefined);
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
            action={<LinkButton onClick={() => heartInput.current?.click()}>심박 추가</LinkButton>}
          >
            코치님이 심박도 보고 싶어 하세요.
          </Notice>
        )}
        <Button full onClick={submit}>
          {showNudge ? "심박 없이 올리기" : "올리기"}
        </Button>
        {selected && (
          <Button full variant="text" onClick={rest}>
            부상·컨디션으로 이번엔 쉬어갈게요
          </Button>
        )}
      </div>

      {isConfirmingRest && (
        <ConfirmSheet
          title="쉬어감으로 올릴까요?"
          body="고른 사진은 올라가지 않고 빠져요."
          confirmLabel="쉬어갈게요"
          onClose={() => setIsConfirmingRest(false)}
          onConfirm={() => save("rest")}
        />
      )}
    </div>
  );
}
