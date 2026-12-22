import { dayName } from "./dates.ts";
import type { Homework, HomeworkKind, Submission, Week } from "./types.ts";
import { TOTAL_WEEKS, dateOf, weekOf } from "./weeks.ts";

/** 숙제 관리에서 코치가 고를 수 있는 종류. 대회 날은 정해져 있어서 바꾸지 않는다. */
export type EditableKind = Exclude<HomeworkKind, "race">;

export const EDITABLE_KINDS: readonly EditableKind[] = ["required", "optional", "rest"];

/**
 * 요일 하나의 입력. 월요일부터 일요일까지 7개이고, 배열 자리가 곧 요일이다.
 * id는 이미 등록된 숙제의 id. 요일을 옮기면 id가 함께 옮겨가서 올린 기록이 그 숙제에 그대로 붙는다.
 */
export type DayDraft = { id?: string; title: string; description: string; kind: HomeworkKind };

export type WeekDraft = { days: DayDraft[]; goal: string };

const DAY_HEADER =
  /^(?:\d{1,2}[/.]\d{1,2}\s*)?\(?[월화수목금토일](?:요일)?\)?(?:\s*\d{1,2}[/.]\d{1,2})?$/;

/** "휴식 또는 8km"는 선택, 빈칸과 "휴식"은 휴식, 나머지는 필수. */
export function guessKind(title: string): EditableKind {
  const text = title.trim();
  if (!text || /^휴식$/.test(text)) return "rest";
  if (/휴식/.test(text) && /또는/.test(text)) return "optional";
  if (/휴식/.test(text)) return "rest";
  return "required";
}

/**
 * 스프레드시트에서 복사한 글을 줄과 칸으로 나눈다 (탭으로 칸, 줄바꿈으로 줄).
 * 칸 안에 줄바꿈이 있으면 시트가 큰따옴표로 감싸므로 그 안의 줄바꿈은 같은 칸으로 읽는다.
 */
export function splitTable(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/\r\n?/g, "\n");

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === "\t") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim()));
}

/**
 * 클립보드 HTML 속 첫 표를 줄과 칸으로 나눈다 (노션, 엑셀, 구글 시트 모두 표를 HTML로도 넣는다).
 * 칸 안의 <br>과 문단은 줄바꿈으로 읽는다. 표가 없으면 null.
 */
export function tableFromHtml(html: string): string[][] | null {
  const table = html.match(/<table\b[\s\S]*?<\/table>/i)?.[0];
  if (!table) return null;
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map(([, tr]) =>
      [...tr.matchAll(/<t([dh])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map((m) => htmlText(m[2])),
    )
    .filter((row) => row.some((c) => c));
  return rows.length ? rows : null;
}

function htmlText(html: string): string {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/<br\b[^>]*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");
  return text
    .split("\n")
    .map((line) => line.replace(/[\s\u00a0]+/g, " ").trim())
    .join("\n")
    .trim();
}

/** 줄과 칸을 붙여넣기 칸에 보일 글로: 탭으로 칸, 칸 안 줄바꿈은 큰따옴표로 감싼다 (splitTable이 다시 읽는 모양). */
export function tableToText(rows: readonly (readonly string[])[]): string {
  return rows
    .map((row) => row.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t"))
    .join("\n");
}

/** 마크다운 표(| 칸 | 칸 |)면 줄과 칸으로. 구분 줄(|---|)은 빼고 <br>은 줄바꿈. 아니면 null. */
function tableFromMarkdown(text: string): string[][] | null {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length || !lines.every((line) => line.startsWith("|"))) return null;
  return lines
    .filter((line) => !(/^[|\s:-]+$/.test(line) && line.includes("-")))
    .map((line) =>
      line
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.replace(/<br\s*\/?>/gi, "\n").trim()),
    );
}

const DAY_ORDER = "월화수목금토일";

function dayIndexOf(cell: string): number {
  const text = cell.trim();
  if (!DAY_HEADER.test(text)) return -1;
  return DAY_ORDER.indexOf(text.match(/[월화수목금토일]/)?.[0] ?? "");
}

/**
 * 요일이 세로로 쌓인 표: 마지막 7줄의 첫 칸이 월~일 차례면 가로 한 줄로 돌린다.
 * 그 앞에는 머리글 한 줄까지만 둘 수 있다. 첫 칸 뒤의 칸들은 줄바꿈으로 이어 한 칸이 된다.
 */
function fromVertical(rows: readonly string[][]): string[] | null {
  if (rows.length < 7 || rows.length > 8) return null;
  const body = rows.slice(-7);
  if (!body.every((row, i) => dayIndexOf(row[0] ?? "") === i)) return null;
  if (!body.some((row) => row.slice(1).some((c) => c.trim()))) return null;
  return body.map((row) =>
    row
      .slice(1)
      .map((c) => c.trim())
      .filter(Boolean)
      .join("\n"),
  );
}

/** 칸 하나: 첫 줄은 훈련명, 나머지 줄은 설명. */
function dayFromCell(cell: string): DayDraft {
  const [first = "", ...rest] = cell
    .trim()
    .split("\n")
    .map((line) => line.trim());
  const kind = guessKind(first);
  return {
    title: first || (kind === "rest" ? "휴식" : ""),
    description: rest.filter(Boolean).join("\n"),
    kind,
  };
}

/**
 * 숙제표 붙여넣기. 월~일 머리글 줄은 빼고, 남은 한 줄이 7칸이어야 등록한다.
 * 마크다운 표도 읽고, 요일이 세로로 쌓인 표(각 줄 첫 칸이 월~일)는 가로로 돌려 읽는다.
 * 맞지 않으면 등록하지 않고 확인을 부탁한다.
 */
export function parseHomeworkTable(
  text: string,
): { ok: true; days: DayDraft[] } | { ok: false; message: string } {
  if (!text.trim()) return { ok: false, message: "숙제표를 먼저 붙여넣어 주세요." };
  const table = tableFromMarkdown(text) ?? splitTable(text);
  const vertical = fromVertical(table);
  if (vertical) return { ok: true, days: vertical.map(dayFromCell) };
  const rows = table.filter(
    (row) => !row.filter((c) => c.trim()).every((c) => DAY_HEADER.test(c.trim())),
  );
  if (rows.length !== 1 || rows[0].length !== 7) {
    const count = rows.length === 1 ? `${rows[0].length}칸이에요` : `${rows.length}줄이에요`;
    return {
      ok: false,
      message: `월~일 7칸이 맞지 않아요 (지금은 ${count}). 숙제표에서 월요일부터 일요일까지 한 줄만 복사해 주세요.`,
    };
  }
  return { ok: true, days: rows[0].map(dayFromCell) };
}

/**
 * 붙여넣을 때: 글자만으로 숙제표가 읽히면 null(그대로 붙인다).
 * 안 읽히고 HTML 표가 함께 왔으면 그 표를 붙여넣기 칸에 넣을 글로 바꿔 준다.
 */
export function pastedTableText(plain: string, html: string): string | null {
  if (parseHomeworkTable(plain).ok) return null;
  const table = html ? tableFromHtml(html) : null;
  return table ? tableToText(table) : null;
}

/** 직접 입력을 시작할 때: 7일 모두 빈 필수 숙제. */
export function blankDays(week = 1): DayDraft[] {
  return withRaceDay(
    week,
    Array.from({ length: 7 }, () => ({ title: "", description: "", kind: "required" as const })),
  );
}

export function registeredWeeks(homework: readonly Homework[]): number[] {
  return [...new Set(homework.map((h) => h.week))].sort((a, b) => a - b);
}

/**
 * 숙제 관리를 메뉴로 열면: 아직 숙제가 없는 가장 가까운 주. 거리가 같으면 뒤의 주(숙제는 미리 내니까).
 * 모두 있으면 이번 주.
 */
export function defaultAdminWeek(homework: readonly Homework[], today: string): number {
  const registered = new Set(registeredWeeks(homework));
  const current = weekOf(today);
  let best: number | null = null;
  for (let week = 1; week <= TOTAL_WEEKS; week++) {
    if (registered.has(week)) continue;
    if (best === null || Math.abs(week - current) <= Math.abs(best - current)) best = week;
  }
  return best ?? current;
}

/** 그 주 월요일 0시가 지나면 시작한 주. 시작한 주는 요일을 옮길 수 없고 표를 다시 붙여넣을 수 없다. */
export function hasWeekStarted(week: number, today: string): boolean {
  return today >= dateOf(week, 0);
}

export const RACE_TITLE = "오사카 마라톤";

/** 12주차 일요일은 대회 칸으로 고정이라 숙제 관리에서 바꿀 수 없다. */
export function isRaceSlot(week: number, dayIndex: number): boolean {
  return week === TOTAL_WEEKS && dayIndex === 6;
}

/** 12주차면 일요일 칸을 대회로 바꿔 둔다. 이미 있던 대회 숙제가 있으면 그대로 쓴다. */
export function withRaceDay(
  week: number,
  days: readonly DayDraft[],
  current: readonly DayDraft[] = [],
): DayDraft[] {
  if (week !== TOTAL_WEEKS) return [...days];
  const race = current.find((d) => d.kind === "race") ?? {
    title: RACE_TITLE,
    description: "",
    kind: "race" as const,
  };
  return days.map((d, i) => (isRaceSlot(week, i) ? race : d));
}

/**
 * 시작 전 주에 표를 다시 붙여넣으면 7일 내용을 한 번에 바꾼다.
 * 요일마다 원래 숙제 id를 이어받아, 기록이 연결된 요일도 같은 숙제로 남는다.
 */
export function repasteDays(
  week: number,
  current: readonly DayDraft[],
  pasted: readonly DayDraft[],
): DayDraft[] {
  const days = pasted.map((d, i) => (current[i]?.id ? { ...d, id: current[i].id } : { ...d }));
  return withRaceDay(week, days, current);
}

/** 등록된 주는 저장된 내용으로, 없는 주는 null (붙여넣기나 직접 입력부터 시작). */
export function weekDraft(
  week: number,
  homework: readonly Homework[],
  weeks: readonly Week[],
): WeekDraft | null {
  const list = homework.filter((h) => h.week === week).sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) return null;
  return {
    days: list.map((h) => ({
      id: h.id,
      title: h.title,
      description: h.description,
      kind: h.kind,
    })),
    goal: weeks.find((w) => w.week === week)?.goal ?? "",
  };
}

export function isWeekDraftChanged(draft: WeekDraft | null, initial: WeekDraft | null): boolean {
  return JSON.stringify(draft) !== JSON.stringify(initial);
}

/** 휴식이 아닌 날은 훈련명이 있어야 한다. 문제가 없으면 null. */
export function checkWeekDraft(week: number, days: readonly DayDraft[]): string | null {
  const empty = days
    .map((d, i) => (d.kind !== "rest" && !d.title.trim() ? dayName(dateOf(week, i)) : null))
    .filter(Boolean);
  return empty.length ? `${empty.join(", ")}요일 훈련명을 적어 주세요.` : null;
}

/** 인증이 이미 있는데 종류가 바뀌는 숙제. 저장 전에 안내한다. */
export function kindChangesWithRecords(
  days: readonly DayDraft[],
  homework: readonly Homework[],
  submissions: readonly Submission[],
): Homework[] {
  return days.flatMap((day) => {
    const old = homework.find((h) => h.id === day.id);
    const changed = old && old.kind !== day.kind;
    return changed && submissions.some((s) => s.homeworkId === old.id) ? [old] : [];
  });
}

/**
 * 요일 옮기기: from 요일의 숙제를 to 요일로 보내고, to 요일에 있던 것은 from 요일로 온다.
 * 대회 날은 정해져 있어서 옮기지 않는다.
 */
export function moveDay(days: readonly DayDraft[], from: number, to: number): DayDraft[] {
  if (from === to || days[from]?.kind === "race" || days[to]?.kind === "race") return [...days];
  const next = [...days];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/**
 * 한 주의 숙제를 저장한 결과. 이미 있던 숙제는 id를 그대로 두어 올린 인증이 그 숙제에 이어지고,
 * 요일을 옮기면 날짜만 바뀐다 (대체 표시는 새 날짜로 다시 계산된다). 새 숙제는 "w{주차}d{요일}".
 * 내용, 종류, 요일이 바뀐 숙제에는 "수정됨"을 남기고,
 * 필수에서 다른 종류로 바뀌어도 이미 올린 기록은 countsAsRequired로 완료를 계속 센다.
 */
export function applyWeekDraft(
  week: number,
  draft: WeekDraft,
  homework: readonly Homework[],
  weeks: readonly Week[],
): { homework: Homework[]; weeks: Week[]; isNew: boolean } {
  const before = new Map(homework.filter((h) => h.week === week).map((h) => [h.id, h]));
  const taken = new Set(homework.map((h) => h.id));
  const newId = (day: number) => {
    let id = `w${week}d${day}`;
    for (let n = 2; taken.has(id); n++) id = `w${week}d${day}-${n}`;
    taken.add(id);
    return id;
  };

  const saved: Homework[] = draft.days.map((day, i) => {
    const title = day.title.trim() || (day.kind === "rest" ? "휴식" : "");
    const description = day.description.trim();
    const date = dateOf(week, i);
    const old = day.id ? before.get(day.id) : undefined;
    if (!old) {
      return {
        id: newId(i),
        week,
        date,
        title,
        description,
        kind: day.kind,
        edited: false,
      };
    }
    const changed =
      old.title !== title ||
      old.description !== description ||
      old.kind !== day.kind ||
      old.date !== date;
    return {
      ...old,
      date,
      title,
      description,
      kind: day.kind,
      edited: old.edited || changed,
    };
  });

  return {
    homework: [...homework.filter((h) => h.week !== week), ...saved],
    weeks: [...weeks.filter((w) => w.week !== week), { week, goal: draft.goal.trim() }].sort(
      (a, b) => a.week - b.week,
    ),
    isNew: before.size === 0,
  };
}
