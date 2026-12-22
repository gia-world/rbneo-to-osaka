"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Button } from "@/components/Button";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { DayEditor } from "@/components/DayEditor";
import { Textarea } from "@/components/Field";
import { useLeaveGuard } from "@/components/LeaveGuard";
import { ErrorText } from "@/components/Message";
import { PageShell } from "@/components/PageShell";
import { Segment } from "@/components/Segment";
import { WeekPicker } from "@/components/WeekPicker";
import { dayOfMonth } from "@/lib/dates";
import {
  applyWeekDraft,
  blankDays,
  checkWeekDraft,
  defaultAdminWeek,
  hasWeekStarted,
  isRaceSlot,
  isWeekDraftChanged,
  kindChangesWithRecords,
  moveDay,
  parseHomeworkTable,
  registeredWeeks,
  pastedTableText,
  repasteDays,
  weekDraft,
  withRaceDay,
  type WeekDraft,
} from "@/lib/homework-admin";
import { useClassStore } from "@/lib/class-store";
import { errorMessage } from "@/lib/db-errors";
import { useFlash } from "@/lib/flash";
import type { User } from "@/lib/types";
import { seasonMode } from "@/lib/season";
import { linkTo } from "@/lib/viewer";
import { dateOf } from "@/lib/weeks";

const MODES = [
  { value: "paste", label: "표 붙여넣기" },
  { value: "manual", label: "직접 입력" },
] as const;

export function HomeworkScreen({
  viewer,
  today,
  query,
  initialWeek,
  openDay,
  backHref,
}: {
  viewer: User;
  today: string;
  query: string;
  /** 없으면 아직 숙제가 없는 첫 주 */
  initialWeek: number | null;
  /** 숙제 상세의 "숙제 수정"으로 들어오면 그 요일을 펼쳐 둔다. */
  openDay: number | null;
  /** 숙제 상세에서 들어오면 그 상세로 돌아가는 주소 */
  backHref: string | null;
}) {
  const { homework, settings } = useClassStore();
  const [week, setWeek] = useState(() => initialWeek ?? defaultAdminWeek(homework, today));
  const [pendingWeek, setPendingWeek] = useState<number | null>(null);
  const isDirty = useRef(false);

  const header = (
    <>
      {backHref && <BackLink href={backHref} label="숙제 상세로" />}
      <h1 className="text-page font-bold">숙제 관리</h1>
      <p className="mt-1 text-small text-sub">등록하면 멤버와 스탭에게 바로 보여요</p>
    </>
  );

  if (viewer.role !== "coach" || seasonMode(today, settings.readOnlyFrom) !== "open") {
    return (
      <PageShell
        role={viewer.role}
        mode={seasonMode(today, settings.readOnlyFrom)}
        query={query}
        header={header}
      >
        <p className="py-12 text-center text-sub">
          {viewer.role !== "coach"
            ? "숙제 관리는 코치님만 할 수 있어요."
            : "이제 숙제는 고칠 수 없어요."}
        </p>
      </PageShell>
    );
  }

  function changeWeek(next: number) {
    if (next === week) return;
    if (isDirty.current) setPendingWeek(next);
    else setWeek(next);
  }

  return (
    <PageShell
      role={viewer.role}
      mode={seasonMode(today, settings.readOnlyFrom)}
      activeTab="homework"
      query={query}
      header={header}
    >
      <div className="flex justify-center">
        <WeekPicker week={week} registeredWeeks={registeredWeeks(homework)} onChange={changeWeek} />
      </div>

      <WeekEditor
        // 주차를 옮기면 처음부터 다시 채운다.
        key={week}
        week={week}
        today={today}
        query={query}
        openDay={week === initialWeek ? openDay : null}
        onDirtyChange={(dirty) => {
          isDirty.current = dirty;
        }}
      />

      {pendingWeek !== null && (
        <ConfirmSheet
          title="저장하지 않고 옮길까요?"
          body="쓰던 내용이 사라져요."
          confirmLabel="옮기기"
          onClose={() => setPendingWeek(null)}
          onConfirm={() => {
            isDirty.current = false;
            setWeek(pendingWeek);
            setPendingWeek(null);
          }}
        />
      )}
    </PageShell>
  );
}

function WeekEditor({
  week,
  today,
  query,
  openDay,
  onDirtyChange,
}: {
  week: number;
  today: string;
  query: string;
  openDay: number | null;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const { homework, weeks, submissions, saveWeek } = useClassStore();
  const { setFlash } = useFlash();
  const [isSaving, setIsSaving] = useState(false);
  const [initial] = useState(() => weekDraft(week, homework, weeks));
  const [draft, setDraft] = useState<WeekDraft | null>(initial);
  const [mode, setMode] = useState<"paste" | "manual">("paste");
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [open, setOpen] = useState<number | null>(openDay);
  const [error, setError] = useState("");
  const [isWarning, setIsWarning] = useState(false);
  const [isRepasting, setIsRepasting] = useState(false);
  const isNew = initial === null;
  const isStarted = hasWeekStarted(week, today);
  const showPaste = (isNew && mode === "paste" && !draft) || isRepasting;

  const dirty = isWeekDraftChanged(draft, initial) || (!draft && pasteText.trim() !== "");
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useLeaveGuard(dirty);

  function startManual() {
    setDraft({ days: blankDays(week), goal: "" });
    setOpen(0);
  }

  function splitPaste() {
    const result = parseHomeworkTable(pasteText);
    if (!result.ok) return setPasteError(result.message);
    setPasteError("");
    setDraft({
      days: draft ? repasteDays(week, draft.days, result.days) : withRaceDay(week, result.days),
      goal: draft?.goal ?? "",
    });
    setIsRepasting(false);
    setPasteText("");
    setOpen(null);
  }

  function update(next: WeekDraft) {
    setDraft(next);
    setError("");
  }

  async function commit() {
    if (!draft || isSaving) return;
    const result = applyWeekDraft(week, draft, homework, weeks);
    setIsSaving(true);
    try {
      await saveWeek(week, result.homework, result.weeks);
    } catch (e) {
      setIsSaving(false);
      setIsWarning(false);
      return setError(errorMessage(e));
    }
    onDirtyChange(false);
    setFlash(`${week}주차 숙제를 ${result.isNew ? "등록했어요" : "수정했어요"}`);
    router.push(linkTo("/week", query, { week }));
  }

  function save() {
    if (!draft) return;
    const message = checkWeekDraft(week, draft.days);
    if (message) return setError(message);
    if (kindChangesWithRecords(draft.days, homework, submissions).length) {
      return setIsWarning(true);
    }
    commit();
  }

  const lockedDays = draft
    ? draft.days.flatMap((d, i) => (d.kind === "race" || isRaceSlot(week, i) ? [i] : []))
    : [];

  return (
    <>
      {isNew && (
        <Segment
          label="등록 방법"
          options={MODES}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setPasteError("");
            if (value === "manual" && !draft) startManual();
            if (value === "paste") setDraft(null);
          }}
        />
      )}

      {!isNew && !isStarted && !isRepasting && (
        <Button full variant="text" onClick={() => setIsRepasting(true)}>
          표 다시 붙여넣기
        </Button>
      )}

      {showPaste && (
        <div className="flex flex-col gap-1.5">
          <Textarea
            label="숙제표에서 월~일 칸을 복사해 붙여넣으세요"
            rows={4}
            value={pasteText}
            onChange={(e) => {
              setPasteText(e.target.value);
              setPasteError("");
            }}
            onPaste={(e) => {
              // 글자만으로 읽히면(엑셀, 구글 시트) 그대로 붙인다. 안 읽히면 함께 온 HTML 표로 읽는다(노션).
              const text = pastedTableText(
                e.clipboardData.getData("text/plain"),
                e.clipboardData.getData("text/html"),
              );
              if (text === null) return;
              e.preventDefault();
              setPasteText(text);
              setPasteError("");
            }}
          />
          <Button full variant="soft" onClick={splitPaste}>
            요일별로 나누기
          </Button>
          {pasteError && <ErrorText>{pasteError}</ErrorText>}
          {isRepasting && (
            <>
              <p className="text-small text-sub">
                7일을 한 번에 바꿔요. 이미 올린 기록은 같은 요일 숙제에 그대로 붙어 있어요.
              </p>
              <Button
                full
                variant="text"
                onClick={() => {
                  setIsRepasting(false);
                  setPasteText("");
                  setPasteError("");
                }}
              >
                붙여넣기 그만두기
              </Button>
            </>
          )}
        </div>
      )}

      {draft && (
        <div className="flex flex-col gap-2">
          {draft.days.map((day, i) => (
            <DayEditor
              key={day.id ?? `new-${i}`}
              dayIndex={i}
              dayNumber={dayOfMonth(dateOf(week, i))}
              title={day.title}
              description={day.description}
              kind={day.kind}
              isOpen={open === i}
              onToggle={() => setOpen(open === i ? null : i)}
              onChange={(changes) =>
                update({
                  ...draft,
                  days: draft.days.map((d, j) => (j === i ? { ...d, ...changes } : d)),
                })
              }
              onMove={(to) => {
                update({ ...draft, days: moveDay(draft.days, i, to) });
                setOpen(to);
              }}
              lockedDays={lockedDays}
              canMove={!isStarted}
            />
          ))}

          <div className="mt-1">
            <Textarea
              label="훈련 목적 (선택)"
              rows={4}
              value={draft.goal}
              onChange={(e) => update({ ...draft, goal: e.target.value })}
            />
          </div>
          {error && <ErrorText>{error}</ErrorText>}
          <Button full onClick={save} disabled={isSaving}>
            {isSaving ? "저장하는 중" : `${week}주차 숙제 ${isNew ? "등록" : "저장"}`}
          </Button>
          {isNew && mode === "paste" && (
            <Button
              full
              variant="text"
              onClick={() => {
                setDraft(null);
                setError("");
              }}
            >
              다시 붙여넣기
            </Button>
          )}
        </div>
      )}

      {isWarning && (
        <ConfirmSheet
          title="이미 인증한 멤버가 있어요"
          body="종류를 바꿔도 인증한 멤버는 완료로 남아요."
          confirmLabel="저장"
          onClose={() => setIsWarning(false)}
          onConfirm={() => {
            setIsWarning(false);
            commit();
          }}
        />
      )}
    </>
  );
}
