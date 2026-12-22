"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, LinkButton, TextLink } from "@/components/Button";
import { CalendarSheet } from "@/components/CalendarSheet";
import { ColorPicker } from "@/components/ColorPicker";
import { Card } from "@/components/Card";
import { Chip, MarkedLegend } from "@/components/Chip";
import { BackLink } from "@/components/BackLink";
import { Badge } from "@/components/Badge";
import { Comment, CommentForm } from "@/components/Comment";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { DayCard } from "@/components/DayCard";
import { DayEditor } from "@/components/DayEditor";
import { Input, Textarea } from "@/components/Field";
import { KindBadge } from "@/components/KindBadge";
import { IntroScreen } from "@/components/IntroScreen";
import { KakaoLoginButton, SwitchKakaoAccountButton } from "@/components/KakaoLoginButton";
import { MemberLegend } from "@/components/MemberLegend";
import { MemberRate } from "@/components/MemberRate";
import { MonthCell } from "@/components/MonthCell";
import { NewDot } from "@/components/NewDot";
import { ErrorText, Notice, Toast } from "@/components/Message";
import { OptionList } from "@/components/OptionList";
import { PageShell } from "@/components/PageShell";
import { PhotoGroup } from "@/components/PhotoGroup";
import { ReplyBell } from "@/components/ReplyBell";
import { PhotoTiles } from "@/components/PhotoTiles";
import { ProgressBar } from "@/components/ProgressBar";
import { RecordCard, RecordMemo } from "@/components/RecordCard";
import { RpePicker } from "@/components/RpePicker";
import { Segment } from "@/components/Segment";
import { Stat } from "@/components/Stat";
import { RecordFeed } from "@/components/RecordFeed";
import { StatRow } from "@/components/StatRow";
import { StatusDot } from "@/components/StatusDot";
import { WeekPicker } from "@/components/WeekPicker";
import { WeekStepper } from "@/components/WeekStepper";
import { DAY_NAMES, weekRange } from "@/lib/weeks";
import {
  LOGIN_FOOTNOTE,
  LOGIN_LABEL,
  LOGIN_SCREEN,
  RECHECK_LABEL,
  SWITCH_ACCOUNT_LABEL,
  WAIT_SCREEN,
} from "@/lib/join";
import {
  DOT_STATUS_LABEL,
  type DotStatus,
  type HomeworkKind,
  MEMBER_COLOR_ORDER,
  type MemberColor,
  type Role,
} from "@/lib/types";

const COLORS = [
  { name: "ink", className: "bg-ink", use: "글자, 알림" },
  { name: "sub", className: "bg-sub", use: "보조 글자" },
  { name: "line", className: "bg-line", use: "입력칸, 빈칸" },
  { name: "hair", className: "bg-hair", use: "카드, 구분선" },
  { name: "soft", className: "bg-soft", use: "선택, 코치" },
  { name: "white", className: "bg-white", use: "모든 배경" },
  { name: "accent", className: "bg-accent", use: "버튼, 오늘" },
  { name: "danger", className: "bg-danger", use: "오류, 삭제" },
] as const;

const MEMBER_COLORS = MEMBER_COLOR_ORDER;
const DOTS: readonly DotStatus[] = ["done", "swapped", "personal", "moved", "empty"];

const ROLES = [
  { value: "member", label: "멤버" },
  { value: "coach", label: "코치님" },
  { value: "staff", label: "스탭" },
] as const satisfies { value: Role; label: string }[];

const KINDS = [
  { value: "required", label: "필수" },
  { value: "optional", label: "선택" },
  { value: "rest", label: "휴식" },
] as const satisfies { value: HomeworkKind; label: string }[];

const HOMEWORK = [
  { value: "sat", label: "토 · 남산 4회전 27.2km", note: "토요 훈련" },
  {
    value: "wed",
    label: "수 · 8km",
    note: "선택 숙제",
    detail: "수요일 숙제를 토요일에 대체한 것으로 표시돼요.",
  },
  { value: "none", label: "숙제 아님 (개인 러닝)" },
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-b border-hair pb-5">
      <h2 className="text-title font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** 개발용: 공통 컴포넌트를 한곳에서 확인하는 페이지. 새 컴포넌트는 여기에도 추가한다. */
export function UiGallery() {
  const [role, setRole] = useState<Role>("member");
  const [week, setWeek] = useState(1);
  const [day, setDay] = useState(5);
  const [rpe, setRpe] = useState<number | null>(7);
  const [color, setColor] = useState<MemberColor | null>(4);
  const [kind, setKind] = useState<HomeworkKind>("required");
  const [homework, setHomework] = useState<string>("sat");
  const [stepWeek, setStepWeek] = useState(2);
  const [photos, setPhotos] = useState<string[]>(["/sample/record.svg", "/sample/heart.svg"]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState("2026-12-12");
  const [isDeleting, setIsDeleting] = useState(false);
  const [comment, setComment] = useState("");
  const [dayTitle, setDayTitle] = useState("1,600m × 6~7");
  const [isDayOpen, setIsDayOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2600);
  }

  return (
    <PageShell
      role={role}
      activeTab="week"
      header={<h1 className="text-page font-bold">공통 컴포넌트</h1>}
    >
      <Section title="색">
        <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
          {COLORS.map((color) => (
            <li key={color.name}>
              <span
                className={`block h-11 rounded-control border border-hair ${color.className}`}
              />
              <b className="text-small">{color.name}</b>
              <span className="block text-badge text-sub">{color.use}</span>
            </li>
          ))}
        </ul>
        <ul className="grid grid-cols-6 gap-2">
          {MEMBER_COLORS.map((color) => (
            <li key={color} className="text-small font-bold">
              <span
                className="block h-11 rounded-control"
                style={{ background: `var(--color-m${color})` }}
              />
              m{color}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="글자">
        <p className="num text-[2.75rem]">3/4 WEEK 01</p>
        <p className="text-page font-bold">화면 제목 24</p>
        <p className="text-title font-bold">카드 제목 17</p>
        <p>본문 16</p>
        <p className="text-memo">메모와 코멘트 15</p>
        <p className="text-small text-sub">보조 글자 14</p>
      </Section>

      <Section title="WeekPicker">
        <div className="flex justify-center">
          <WeekPicker week={week} registeredWeeks={[1, 2, 3]} onChange={setWeek} />
        </div>
      </Section>

      <Section title="Button">
        <Button full onClick={() => showToast("숙제 완료! 칸을 채웠어요")}>
          올리기
        </Button>
        <Button full variant="soft">
          요일별로 나누기
        </Button>
        <Button full variant="text">
          다른 날짜 고르기
        </Button>
        <ButtonLink href="/ui" full variant="soft">
          숙제 등록하기 (링크)
        </ButtonLink>
        <div className="flex justify-between">
          <TextLink href="/ui">숙제 관리 (링크)</TextLink>
          <LinkButton>숙제 수정</LinkButton>
          <LinkButton tone="danger" onClick={() => setIsDeleting(true)}>
            삭제
          </LinkButton>
        </div>
      </Section>

      <Section title="Segment">
        <Segment label="종류" options={KINDS} value={kind} onChange={setKind} />
      </Section>

      <Section title="WeekStepper">
        <div className="flex justify-end">
          <WeekStepper
            label={weekRange(stepWeek)}
            canPrev={stepWeek > 1}
            canNext={stepWeek < 3}
            onPrev={() => setStepWeek(stepWeek - 1)}
            onNext={() => setStepWeek(stepWeek + 1)}
          />
        </div>
      </Section>

      <Section title="Chip">
        <div className="grid grid-cols-7 gap-1">
          {DAY_NAMES.map((name, i) => (
            <Chip
              key={name}
              selected={day === i}
              caption={name}
              marked={i === 0 || i === 2}
              disabled={i === 6}
              onClick={() => setDay(i)}
            >
              {7 + i}
            </Chip>
          ))}
        </div>
        <MarkedLegend />
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <Chip
              key={n}
              selected={rpe === n}
              aria-label={`RPE ${n}`}
              onClick={() => setRpe(n)}
              className="num text-[1.3125rem]"
            >
              {n}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="RpePicker">
        <RpePicker value={rpe} onChange={setRpe} />
        <RpePicker value={null} optional onChange={() => {}} />
      </Section>

      <Section title="ColorPicker">
        <ColorPicker
          choices={([1, 2, 3, 4, 5, 6] as const).map((c) => ({
            color: c,
            takenBy: c <= 2 ? `멤버 ${c}` : null,
          }))}
          value={color}
          onChange={setColor}
        />
      </Section>

      <Section title="OptionList">
        <OptionList
          label="어떤 숙제인가요?"
          options={HOMEWORK}
          value={homework}
          onChange={setHomework}
        />
        <LinkButton onClick={() => setIsCalendarOpen(true)}>
          다른 날짜 고르기 (CalendarSheet)
        </LinkButton>
        {isCalendarOpen && (
          <CalendarSheet
            value={calendarDate}
            min="2026-12-07"
            max="2027-01-15"
            note="훈련이 시작된 12월 7일부터 오늘까지 고를 수 있어요."
            marked={new Set(["2026-12-08", "2026-12-10", "2026-12-12"])}
            onClose={() => setIsCalendarOpen(false)}
            onPick={(date) => {
              setCalendarDate(date);
              setIsCalendarOpen(false);
              showToast(`${date}을 골랐어요`);
            }}
          />
        )}
      </Section>

      <Section title="Field">
        <Input label="훈련명" placeholder="예: 1,600m × 6~7" />
        <Textarea label="설명" placeholder="페이스, 회복 시간, 조별 안내 등" />
      </Section>

      <Section title="PhotoGroup">
        <PhotoGroup
          title="기록 캡처"
          hint="(필수)"
          photos={photos}
          limit={5}
          onAdd={(files) =>
            setPhotos((list) => [...list, ...files.map((f) => URL.createObjectURL(f))].slice(0, 5))
          }
          onRemove={(i) => setPhotos((list) => list.filter((_, j) => j !== i))}
        />
        <PhotoGroup
          title="상세 심박"
          hint="(선택)"
          photos={[]}
          limit={5}
          onAdd={() => {}}
          onRemove={() => {}}
        />
      </Section>

      <Section title="Card · KindBadge">
        <Card>
          <span className="flex items-center gap-1.5">
            <b className="text-title">Zone 2 15km</b>
            <KindBadge kind="required" />
          </span>
          <span className="text-small text-sub">135~145bpm</span>
        </Card>
        <Card tone="today">
          <span className="flex items-center gap-1.5">
            <b className="text-title">휴식 또는 8km</b>
            <KindBadge kind="optional" />
          </span>
        </Card>
        <Card tone="rest">
          <span className="flex items-center gap-1.5">
            <b className="text-title">휴식</b>
            <KindBadge kind="rest" />
          </span>
        </Card>
        <Card tone="soft">참고 정보</Card>
      </Section>

      <Section title="DayCard · Stat">
        <div className="flex justify-end">
          <Stat value="3/4" label="내 숙제" />
        </div>
        <DayCard
          dayName="화"
          dayNumber={8}
          title="1,600m × 6~7"
          aside="수요일에 완료"
          sub="A조 5:30/km · B조 5:45/km"
          href="/ui"
        >
          <span className="mt-2 flex gap-1.5">
            {MEMBER_COLORS.map((color) => (
              <StatusDot
                key={color}
                status={color === 1 ? "swapped" : color === 3 ? "empty" : "done"}
                color={color}
                size="l"
                name={`멤버 ${color}`}
              />
            ))}
          </span>
        </DayCard>
        <DayCard
          dayName="토"
          dayNumber={12}
          title="남산 4회전 27.2km"
          aside="오늘"
          asideTone="accent"
          tone="today"
        />
        <DayCard dayName="일" dayNumber={13} title="휴식" tone="rest" />
        <DayCard
          dayName="일"
          dayNumber={28}
          title="오사카 마라톤"
          badge={<KindBadge kind="race" />}
          sub="42.195km · 오사카"
        />
      </Section>

      <Section title="DayEditor">
        <DayEditor
          dayIndex={1}
          dayNumber={8}
          title={dayTitle}
          description="A조 5:30/km · B조 5:45/km"
          kind="required"
          isOpen={isDayOpen}
          onToggle={() => setIsDayOpen(!isDayOpen)}
          onChange={(changes) => changes.title !== undefined && setDayTitle(changes.title)}
          onMove={(to) => showToast(`${DAY_NAMES[to]}요일로 옮겨요`)}
        />
        <DayEditor
          dayIndex={6}
          dayNumber={28}
          title="오사카 마라톤"
          description="42.195km · 오사카"
          kind="race"
          isOpen={false}
          onToggle={() => {}}
          onChange={() => {}}
          onMove={() => {}}
        />
        <DayEditor
          dayIndex={2}
          dayNumber={23}
          title="Zone 2 12km"
          description="시작한 주라 요일은 옮길 수 없어요"
          kind="required"
          isOpen
          canMove={false}
          onToggle={() => {}}
          onChange={() => {}}
          onMove={() => {}}
        />
      </Section>

      <Section title="ReplyBell (코치 답글 알림)">
        <div className="flex items-center gap-6">
          <ReplyBell
            unread={1}
            label="답글 알림, 새 답글 1개"
            rows={[
              {
                id: "r1",
                color: 1,
                head: "지혜 · 12/23 인터벌에 답글",
                text: "감사합니다! 다음 주에도 이 페이스로 해 볼게요.",
                unread: true,
                href: "/ui",
              },
              {
                id: "r2",
                color: 3,
                head: "민수 · 12/20 27.2km에 답글",
                text: "네, 다음엔 보급 챙길게요.",
                unread: false,
                href: "/ui",
              },
            ]}
          />
          <ReplyBell unread={0} label="답글 알림" rows={[]} />
        </div>
      </Section>

      <Section title="IntroScreen · KakaoLoginButton">
        <div className="flex h-96 overflow-hidden rounded-card border border-hair">
          <IntroScreen
            {...LOGIN_SCREEN}
            action={<KakaoLoginButton next="/ui" label={LOGIN_LABEL} footnote={LOGIN_FOOTNOTE} />}
          />
        </div>
        <div className="flex h-[32rem] overflow-hidden rounded-card border border-hair">
          <IntroScreen
            {...WAIT_SCREEN}
            note="카카오 계정 김러너로 로그인했어요."
            action={
              <div className="flex flex-col items-center gap-1">
                <Button full>{RECHECK_LABEL}</Button>
                <SwitchKakaoAccountButton next="/ui" label={SWITCH_ACCOUNT_LABEL} />
              </div>
            }
          />
        </div>
      </Section>

      <Section title="NewDot · StatRow">
        <p className="flex items-center gap-1.5 font-bold">
          1,600m × 6 <NewDot />
        </p>
        <StatRow
          items={[
            { value: "86%", label: "숙제 달성률" },
            { value: "12회", label: "올린 기록" },
            { value: "5.4", label: "평균 RPE" },
          ]}
        />
      </Section>

      <Section title="MemberRate">
        <div className="grid grid-cols-2 gap-1.5">
          <MemberRate name="지혜" color={1} percent={86} selected onClick={() => {}} />
          <MemberRate name="멤버 2" color={2} percent={null} selected={false} onClick={() => {}} />
        </div>
      </Section>

      <Section title="MonthCell">
        <div className="grid grid-cols-7 gap-[3px]">
          <MonthCell />
          <MonthCell
            day={8}
            label="전체 보기"
            onClick={() => {}}
            dots={MEMBER_COLORS.map((color) => ({
              name: `멤버 ${color}`,
              color,
              status: color === 1 ? "moved" : color === 3 ? "personal" : "done",
              withPersonal: color === 2,
              dim: false,
            }))}
          />
          <MonthCell
            day={9}
            label="강조"
            isToday
            onClick={() => {}}
            dots={MEMBER_COLORS.map((color) => ({
              name: `멤버 ${color}`,
              color,
              status: color < 3 ? "done" : "empty",
              withPersonal: false,
              dim: color !== 1,
            }))}
          />
          <MonthCell
            day={8}
            label="개인 이동"
            onClick={() => {}}
            text={{ main: "→ 수", sub: "", status: "moved", color: 1 }}
          />
          <MonthCell
            day={9}
            label="개인 대체"
            onClick={() => {}}
            text={{ main: "인터벌", sub: "화 숙제", status: "swapped", color: 1 }}
          />
          <MonthCell
            day={10}
            label="개인 러닝"
            onClick={() => {}}
            text={{ main: "개인", sub: "RPE 3", status: "personal", color: 1 }}
          />
          <MonthCell day={28} label="대회" isRace />
        </div>
      </Section>

      <Section title="RecordFeed">
        <RecordFeed
          records={[
            {
              id: "demo-1",
              runDate: "2026-12-09",
              name: "지혜",
              color: 1,
              note: "화 숙제 대체",
              rpe: 8,
              memo: "야근하고 수요일에 뛰었어요.",
              photos: [],
              comments: [
                {
                  id: "c1",
                  author: { role: "coach", name: "코치" },
                  body: "좋아요!",
                  canDelete: false,
                },
              ],
              awaiting: false,
            },
            {
              id: "demo-2",
              runDate: "2026-12-09",
              name: "멤버 2",
              color: 2,
              note: "",
              rpe: null,
              memo: "",
              photos: [],
              comments: [],
              awaiting: false,
              moved: { text: "수요일에 완료했어요", href: "/ui" },
            },
          ]}
          onComment={async () => true}
          onDeleteComment={() => {}}
        />
      </Section>

      <Section title="MemberLegend">
        <MemberLegend
          members={[1, 2, 3, 4, 5, 6].map((c) => ({
            id: `u${c}`,
            name: `멤버 ${c}`,
            color: c as MemberColor,
          }))}
        />
      </Section>

      <Section title="StatusDot">
        <ul className="grid grid-cols-2 gap-2">
          {DOTS.map((status) => (
            <li key={status} className="flex items-center gap-2">
              <StatusDot status={status} color={1} size="l" />
              {DOT_STATUS_LABEL[status]}
            </li>
          ))}
          <li className="flex items-center gap-2">
            <StatusDot status="done" color={1} size="l" withPersonal />
            숙제 + 개인 러닝
          </li>
        </ul>
        <div className="flex gap-1.5">
          {MEMBER_COLORS.map((color) => (
            <StatusDot
              key={color}
              status={color === 1 ? "swapped" : "done"}
              color={color}
              size="l"
              name={`멤버 ${color}`}
            />
          ))}
        </div>
      </Section>

      <Section title="ProgressBar">
        <span className="flex justify-between text-small font-semibold">
          멤버 3 <span className="num text-title">67%</span>
        </span>
        <ProgressBar percent={67} color={3} label="멤버 3 달성률" />
      </Section>

      <Section title="RecordCard · PhotoTiles · Badge">
        <RecordCard
          name="멤버 2"
          color={2}
          note="수요일에 완료"
          rpe={6}
          badge={<Badge>코멘트 대기</Badge>}
          editHref="/ui"
        >
          {/* canDownload: 코치에게만 크게 보기에 사진 저장 버튼 */}
          <PhotoTiles
            runDate="2026-12-09"
            owner="멤버 2"
            canDownload
            photos={[
              { kind: "record", url: "/sample/record.svg" },
              { kind: "heart", url: "/sample/heart.svg" },
            ]}
          />
          <RecordMemo>
            후반에 살짝 힘들었어요.
            https://example.com/a/very/long/link/that/should/wrap/inside/the/card
          </RecordMemo>
        </RecordCard>
      </Section>

      <Section title="Comment · CommentForm · BackLink">
        <BackLink href="/ui" />
        <Card className="flex flex-col gap-2">
          <Comment author={{ role: "coach", name: "코치" }} body="페이스 흔들림이 적어서 좋아요." />
          <Comment author={{ role: "member", name: "멤버 4" }} body="야근하고 뛴 거 대단해요!" />
          <Comment
            author={{ role: "staff", name: "1" }}
            body="끝까지 멋졌어요!"
            onDelete={() => setIsDeleting(true)}
          />
          <CommentForm
            label="멤버 2 기록에 코멘트"
            value={comment}
            onChange={setComment}
            onSubmit={() => setComment("")}
          />
        </Card>
      </Section>

      <Section title="Notice · Error">
        <Notice action={<LinkButton>숙제 보기</LinkButton>}>
          보기 전용 기간이에요. 4월 1일에 앱이 닫혀요.
        </Notice>
        <ErrorText>RPE를 골라 주세요.</ErrorText>
      </Section>

      <Section title="BottomNav">
        <Segment label="역할" options={ROLES} value={role} onChange={setRole} />
        <p className="text-small text-sub">역할을 바꾸면 아래 메뉴가 달라져요.</p>
      </Section>

      {isDeleting && (
        <ConfirmSheet
          title="이 기록을 삭제할까요?"
          body="사진, 메모, 코멘트가 함께 사라지고 되돌릴 수 없어요."
          confirmLabel="삭제"
          danger
          onClose={() => setIsDeleting(false)}
          onConfirm={() => setIsDeleting(false)}
        />
      )}
      <Toast message={toast} />
    </PageShell>
  );
}
