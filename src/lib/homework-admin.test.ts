import assert from "node:assert/strict";
import { test } from "node:test";
import { achievement } from "./homework.ts";
import {
  applyWeekDraft,
  blankDays,
  checkWeekDraft,
  defaultAdminWeek,
  hasWeekStarted,
  isRaceSlot,
  repasteDays,
  guessKind,
  isWeekDraftChanged,
  kindChangesWithRecords,
  moveDay,
  parseHomeworkTable,
  pastedTableText,
  splitTable,
  tableFromHtml,
  weekDraft,
} from "./homework-admin.ts";
import { SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_WEEKS } from "./sample.ts";

test("종류 짐작: 빈칸과 휴식은 휴식, '휴식 또는'은 선택, 나머지는 필수", () => {
  assert.equal(guessKind(""), "rest");
  assert.equal(guessKind("휴식"), "rest");
  assert.equal(guessKind("휴식 또는 8km"), "optional");
  assert.equal(guessKind("Zone 2 15km"), "required");
});

test("칸 안의 줄바꿈은 따옴표 안이면 같은 칸으로 읽는다", () => {
  assert.deepEqual(splitTable('a\t"b\nc"\td\ne\tf'), [
    ["a", "b\nc", "d"],
    ["e", "f"],
  ]);
  assert.deepEqual(splitTable('"say ""hi"""'), [['say "hi"']]);
});

test("숙제표 붙여넣기: 첫 줄은 훈련명, 나머지는 설명, 머리글 줄은 뺀다", () => {
  const text = [
    "월\t화\t수\t목\t금\t토\t일",
    '휴식\t"1,600m × 6~7\nA조 5:30/km"\t"휴식 또는 8km\n7:00/km"\tZone 2 15km\t조깅 5km\t"남산 4회전 27.2km\n토요 훈련"\t',
  ].join("\n");
  const result = parseHomeworkTable(text);
  assert.ok(result.ok);
  assert.deepEqual(
    result.days.map((d) => [d.title, d.kind]),
    [
      ["휴식", "rest"],
      ["1,600m × 6~7", "required"],
      ["휴식 또는 8km", "optional"],
      ["Zone 2 15km", "required"],
      ["조깅 5km", "required"],
      ["남산 4회전 27.2km", "required"],
      ["휴식", "rest"],
    ],
  );
  assert.equal(result.days[1].description, "A조 5:30/km");
});

test("날짜가 붙은 머리글도 뺀다", () => {
  const text =
    "12/21(월)\t12/22(화)\t12/23(수)\t12/24(목)\t12/25(금)\t12/26(토)\t12/27(일)\na\tb\tc\td\te\tf\tg";
  assert.ok(parseHomeworkTable(text).ok);
});

test("7칸이 맞지 않으면 등록하지 않고 확인을 부탁한다", () => {
  const six = parseHomeworkTable("a\tb\tc\td\te\tf");
  assert.equal(six.ok, false);
  assert.match(!six.ok ? six.message : "", /지금은 6칸이에요/);
  const twoRows = parseHomeworkTable("a\tb\tc\td\te\tf\tg\nh\ti\tj\tk\tl\tm\tn");
  assert.match(!twoRows.ok ? twoRows.message : "", /지금은 2줄이에요/);
  assert.equal(parseHomeworkTable("  ").ok, false);
});

test("숙제 관리는 아직 숙제가 없는 가장 가까운 주부터 연다", () => {
  // 예시 데이터는 1, 2, 3, 12주차가 등록돼 있다.
  assert.equal(defaultAdminWeek(SAMPLE_HOMEWORK, "2026-12-21"), 4);
  assert.equal(defaultAdminWeek(SAMPLE_HOMEWORK, "2027-02-23"), 11);
  // 2주차만 빠졌다면 3주차에서 2주차와 4주차가 같은 거리라 뒤의 주.
  const gap = SAMPLE_HOMEWORK.filter((h) => h.week !== 2 && h.week !== 4);
  assert.equal(defaultAdminWeek(gap, "2026-12-21"), 4);
  // 모두 등록돼 있으면 이번 주.
  const all = Array.from({ length: 12 }, (_, i) => ({ ...SAMPLE_HOMEWORK[0], week: i + 1 }));
  assert.equal(defaultAdminWeek(all, "2026-12-21"), 3);
  assert.equal(weekDraft(4, SAMPLE_HOMEWORK, SAMPLE_WEEKS), null);
  const week1 = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  assert.equal(week1.days.length, 7);
  assert.equal(week1.days[1].title, "1,600m × 6~7");
  assert.ok(week1.goal.startsWith("포인트 훈련"));
});

test("휴식이 아닌 날은 훈련명이 있어야 한다", () => {
  const days = blankDays();
  days[0] = { title: "", description: "", kind: "rest" };
  for (const i of [2, 4, 5, 6]) days[i] = { title: "조깅", description: "", kind: "required" };
  assert.equal(checkWeekDraft(4, days), "화, 목요일 훈련명을 적어 주세요.");
  days[1].title = "인터벌";
  days[3].kind = "rest";
  assert.equal(checkWeekDraft(4, days), null);
});

test("새 주차 등록: id는 주차와 요일, 휴식 칸의 빈 이름은 '휴식'", () => {
  const days = blankDays().map((d, i) =>
    i === 0 ? { ...d, kind: "rest" as const } : { ...d, title: `훈련 ${i}` },
  );
  const result = applyWeekDraft(4, { days, goal: " 목적 " }, SAMPLE_HOMEWORK, SAMPLE_WEEKS);
  assert.equal(result.isNew, true);
  const week4 = result.homework.filter((h) => h.week === 4);
  assert.deepEqual(
    week4.map((h) => h.id),
    ["w4d0", "w4d1", "w4d2", "w4d3", "w4d4", "w4d5", "w4d6"],
  );
  assert.equal(week4[0].title, "휴식");
  assert.equal(week4[0].date, "2026-12-28");
  assert.equal(result.weeks.find((w) => w.week === 4)!.goal, "목적");
});

test("고친 숙제에만 '수정됨'을 남기고, 인증은 같은 id로 이어진다", () => {
  const draft = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  const changed = {
    ...draft,
    days: draft.days.map((d, i) => (i === 3 ? { ...d, title: "Zone 2 14km" } : d)),
  };
  assert.equal(isWeekDraftChanged(changed, draft), true);
  assert.equal(isWeekDraftChanged(draft, weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)), false);
  const result = applyWeekDraft(1, changed, SAMPLE_HOMEWORK, SAMPLE_WEEKS);
  assert.equal(result.isNew, false);
  const week1 = result.homework.filter((h) => h.week === 1);
  assert.deepEqual(
    week1.filter((h) => h.edited).map((h) => h.id),
    ["w1d3"],
  );
  assert.equal(result.homework.length, SAMPLE_HOMEWORK.length);
});

test("인증이 있는 숙제의 종류를 바꾸면 저장 전에 알려준다", () => {
  const draft = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  const days = draft.days.map((d, i) => (i === 4 ? { ...d, kind: "optional" as const } : d));
  assert.deepEqual(
    kindChangesWithRecords(days, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS).map((h) => h.id),
    ["w1d4"],
  );
  assert.deepEqual(kindChangesWithRecords(draft.days, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS), []);
});

test("필수가 선택으로 바뀌어도 이미 인증한 멤버는 완료로 계속 세고, 안 한 멤버는 뺀다", () => {
  const draft = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  const days = draft.days.map((d, i) => (i === 4 ? { ...d, kind: "optional" as const } : d));
  const { homework } = applyWeekDraft(1, { ...draft, days }, SAMPLE_HOMEWORK, SAMPLE_WEEKS);
  const week1 = homework.filter((h) => h.week === 1);
  // 지혜는 금요일을 했으므로 그대로 4개 중 3개.
  assert.deepEqual(achievement("u1", week1, SAMPLE_SUBMISSIONS, "2026-12-12", 1), {
    done: 3,
    due: 4,
  });
  // 멤버 3은 금요일을 안 했으므로 금요일이 빠져 3개 중 2개.
  assert.deepEqual(achievement("u3", week1, SAMPLE_SUBMISSIONS, "2026-12-12", 1), {
    done: 2,
    due: 3,
  });
});

test("요일을 옮기면 숙제 id가 함께 옮겨가 기록이 그대로 붙고, 대체는 새 날짜로 다시 계산된다", () => {
  const draft = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  // 화요일 인터벌을 수요일로, 수요일 선택 숙제를 화요일로
  const days = moveDay(draft.days, 1, 2);
  assert.equal(days[2].id, "w1d1");
  const { homework } = applyWeekDraft(1, { ...draft, days }, SAMPLE_HOMEWORK, SAMPLE_WEEKS);
  const interval = homework.find((h) => h.id === "w1d1")!;
  assert.equal(interval.date, "2026-12-09");
  assert.equal(interval.edited, true);
  // 지혜는 수요일에 뛰었으니 이제 그날 한 것이고, 다른 멤버는 화요일에 미리 한 대체가 된다.
  const week1 = homework.filter((h) => h.week === 1);
  assert.deepEqual(achievement("u1", week1, SAMPLE_SUBMISSIONS, "2026-12-12", 1), {
    done: 3,
    due: 4,
  });
});

test("대회 날은 옮기지 않는다", () => {
  const draft = weekDraft(12, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  assert.deepEqual(moveDay(draft.days, 5, 6), draft.days);
});

test("새로 등록한 숙제 id가 이미 있으면 겹치지 않게 만든다", () => {
  const draft = weekDraft(1, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!;
  // 월요일(휴식)을 비우고 새 숙제로 바꾼 것처럼 id 없이 넣는다
  const days = draft.days.map((d, i) =>
    i === 0 ? { title: "조깅", description: "", kind: "required" as const } : d,
  );
  const { homework } = applyWeekDraft(1, { ...draft, days }, SAMPLE_HOMEWORK, SAMPLE_WEEKS);
  assert.ok(homework.some((h) => h.id === "w1d0-2" && h.title === "조깅"));
  assert.equal(homework.filter((h) => h.week === 1).length, 7);
});

test("주가 시작되면 요일을 옮길 수 없다 (그 주 월요일 0시부터)", () => {
  assert.equal(hasWeekStarted(4, "2026-12-27"), false);
  assert.equal(hasWeekStarted(4, "2026-12-28"), true);
});

test("12주차 일요일은 대회 칸으로 고정한다", () => {
  const days = blankDays(12);
  assert.equal(days[6].kind, "race");
  assert.equal(days[6].title, "오사카 마라톤");
  assert.equal(blankDays(4)[6].kind, "required");
  assert.equal(isRaceSlot(12, 6), true);
  assert.equal(isRaceSlot(11, 6), false);
});

test("표 다시 붙여넣기: 요일마다 원래 숙제 id를 이어받고 대회 칸은 그대로", () => {
  const current = weekDraft(12, SAMPLE_HOMEWORK, SAMPLE_WEEKS)!.days;
  const pasted = parseHomeworkTable("a\tb\tc\td\te\tf\tg");
  assert.ok(pasted.ok);
  const days = repasteDays(12, current, pasted.ok ? pasted.days : []);
  assert.deepEqual(
    days.map((d) => d.id),
    current.map((d) => d.id),
  );
  assert.equal(days[0].title, "a");
  assert.deepEqual(days[6], current[6]);
});

const titles = (text: string) => {
  const r = parseHomeworkTable(text);
  return r.ok
    ? r.days.map((d) => (d.description ? `${d.title}/${d.description}` : d.title))
    : r.message;
};
const WEEK = [
  "휴식",
  "2,000m × 4/A조 4:45/km",
  "휴식 또는 8km",
  "Zone 2 15km",
  "조깅 6km",
  "남산 4회전/27.2km",
  "휴식",
];

test("노션 표(HTML): 칸 안 줄바꿈까지 읽고, 머리글 줄은 뺀다", () => {
  const html =
    '<meta charset="utf-8"><table><tbody>' +
    "<tr><td>월</td><td>화</td><td>수</td><td>목</td><td>금</td><td>토</td><td>일</td></tr>" +
    "<tr><td>휴식</td><td>2,000m &times; 4<br>A조 4:45/km</td><td>휴식 또는 8km</td>" +
    "<td><p>Zone 2 15km</p></td><td>조깅 6km</td><td>남산 4회전<br/>27.2km</td><td>휴식</td></tr>" +
    "</tbody></table>";
  // 노션은 글자로는 칸 안 줄바꿈을 따옴표 없이 넣어서 글자만으로는 안 읽힌다.
  const plain =
    "월\t화\t수\t목\t금\t토\t일\n휴식\t2,000m × 4\nA조 4:45/km\t휴식 또는 8km\tZone 2 15km\t조깅 6km\t남산 4회전\n27.2km\t휴식";
  const text = pastedTableText(plain, html.replace("&times;", "×"));
  assert.ok(text);
  assert.deepEqual(titles(text), WEEK);
});

test("엑셀·구글 시트: 글자만으로 읽히면 HTML은 쓰지 않고 그대로 붙인다", () => {
  const plain =
    '휴식\t"2,000m × 4\nA조 4:45/km"\t휴식 또는 8km\tZone 2 15km\t조깅 6km\t"남산 4회전\n27.2km"\t휴식';
  assert.equal(pastedTableText(plain, "<table><tr><td>x</td></tr></table>"), null);
  assert.deepEqual(titles(plain), WEEK);
  // HTML 표가 없으면 아무것도 바꾸지 않는다.
  assert.equal(pastedTableText("a\nb", "<p>a</p>"), null);
});

test("엑셀 HTML: 칸 속성, 같은 칸 줄바꿈 <br style>, 글자 엔티티", () => {
  const rows = tableFromHtml(
    "<html><body><!--StartFragment--><table border=0>\n<col width=72>\n" +
      "<tr height=40>\n  <td class=xl65 width=72>Zone 2<br style='mso-data-placement:same-cell;'>135~145bpm</td>\n" +
      "  <td>A&amp;B &lt;5:00&gt;&nbsp;km</td>\n</tr>\n</table><!--EndFragment--></body></html>",
  );
  assert.deepEqual(rows, [["Zone 2\n135~145bpm", "A&B <5:00> km"]]);
  assert.equal(tableFromHtml("<p>표 아님</p>"), null);
});

test("마크다운 표: 구분 줄은 빼고 <br>은 줄바꿈", () => {
  const md = [
    "| 월 | 화 | 수 | 목 | 금 | 토 | 일 |",
    "|---|:---:|---|---|---|---|---|",
    "| 휴식 | 2,000m × 4<br>A조 4:45/km | 휴식 또는 8km | Zone 2 15km | 조깅 6km | 남산 4회전<br/>27.2km | 휴식 |",
  ].join("\n");
  assert.deepEqual(titles(md), WEEK);
});

test("요일이 세로인 표: 첫 칸이 월~일이면 가로로 돌려 읽는다", () => {
  const vertical = [
    "요일\t훈련\t설명",
    "월\t휴식\t",
    "화\t2,000m × 4\tA조 4:45/km",
    "수\t휴식 또는 8km",
    "목\tZone 2 15km",
    "금\t조깅 6km",
    "토\t남산 4회전\t27.2km",
    "일\t",
  ].join("\n");
  assert.deepEqual(titles(vertical), WEEK);
  // 머리글 없이, 날짜가 붙은 요일도
  const dated = vertical
    .split("\n")
    .slice(1)
    .map((l, i) => l.replace(/^./, `12/${7 + i} (${"월화수목금토일"[i]})`));
  assert.deepEqual(titles(dated.join("\n")), WEEK);
});

test("숙제만 세로 7줄이거나 요일 차례가 틀리면 등록하지 않는다", () => {
  const onlyHomework = "휴식\n2,000m × 4\n휴식 또는 8km\nZone 2 15km\n조깅 6km\n남산 4회전\n휴식";
  assert.match(String(titles(onlyHomework)), /지금은 7줄이에요/);
  const wrongOrder = "화\ta\n월\tb\n수\tc\n목\td\n금\te\n토\tf\n일\tg";
  assert.match(String(titles(wrongOrder)), /지금은 7줄이에요/);
});
