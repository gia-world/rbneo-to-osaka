"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, LinkButton } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { Input, Textarea } from "@/components/Field";
import { ErrorText, Notice } from "@/components/Message";
import { OptionList } from "@/components/OptionList";
import { PageShell } from "@/components/PageShell";
import { PhotoSlot } from "@/components/PhotoSlot";
import { RpePicker } from "@/components/RpePicker";
import {
  NOT_HOMEWORK,
  checkRecord,
  defaultHomeworkId,
  homeworkOption,
  parseDistance,
  recordDays,
  recordToast,
  remainingHomework,
  swapMessage,
} from "@/lib/record";
import { useSampleStore } from "@/lib/sample-store";
import type { Photo, Submission, User } from "@/lib/types";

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

  const [runDate, setRunDate] = useState(today);
  /** 직접 고르기 전에는 undefined: 그날 숙제를 자동으로 고른다. */
  const [pickedId, setPickedId] = useState<string>();
  const [recordPhoto, setRecordPhoto] = useState<string | null>(null);
  const [heartPhoto, setHeartPhoto] = useState<string | null>(null);
  const [rpe, setRpe] = useState<number | null>(null);
  const [distance, setDistance] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");
  const [nudged, setNudged] = useState(false);

  const remaining = remainingHomework({
    userId: viewer.id,
    runDate,
    today,
    homework,
    submissions,
  });
  const isPickedValid = pickedId === NOT_HOMEWORK || remaining.some((hw) => hw.id === pickedId);
  const selectedId =
    pickedId !== undefined && isPickedValid ? pickedId : defaultHomeworkId(remaining, runDate);
  const selected = remaining.find((hw) => hw.id === selectedId) ?? null;
  const options = [
    ...remaining.map((hw) => homeworkOption(hw, runDate)),
    { value: NOT_HOMEWORK, label: "숙제 아님" },
  ];
  const swap = selected && swapMessage(selected, runDate);
  const showNudge = nudged && !heartPhoto;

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
    router.push(`/week${query}`);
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

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="field-label">언제 뛰었나요?</legend>
        <div className="grid grid-cols-7 gap-1">
          {recordDays(today).map((day) => (
            <Chip
              key={day.date}
              selected={day.date === runDate}
              caption={day.dayName}
              onClick={() => {
                if (day.isFuture) return setError("아직 오지 않은 날은 고를 수 없어요.");
                setRunDate(day.date);
                setPickedId(undefined);
                setError("");
              }}
            >
              {day.dayNumber}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div>
        {remaining.length > 0 ? (
          <OptionList
            label="어떤 숙제인가요?"
            options={options}
            value={selectedId}
            onChange={(value) => {
              setPickedId(value);
              setError("");
            }}
          />
        ) : (
          <>
            <p className="field-label">어떤 숙제인가요?</p>
            <p className="text-memo">남은 숙제가 없어요. 숙제 외 러닝으로 기록돼요.</p>
          </>
        )}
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
          <Button full variant="text" onClick={() => save("rest")}>
            부상·컨디션으로 이번엔 쉬어갈게요
          </Button>
        )}
      </div>
    </div>
  );
}
