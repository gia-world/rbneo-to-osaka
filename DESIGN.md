# 디자인 규칙

값은 모두 `src/app/globals.css`의 `@theme`에 있다. 화면에서 색 코드나 글자 크기를 직접 쓰지 않는다.
실제 모습은 `/ui` 페이지에서 확인한다.

## 색

- 배경은 모두 흰색. 구분은 `hair` 테두리로 하고 그림자는 쓰지 않는다.
- `accent`는 버튼, 오늘, 선택한 것. `danger`는 오류와 삭제.
- `soft`는 선택한 항목, 안내, 코치 코멘트.
- `m1`~`m6`은 사람을 구분할 때만 쓴다. 위에 올리는 기호는 늘 `ink`.
- 상태는 색만으로 나타내지 않는다. 기호나 글자를 함께 쓴다.

## 글자

- 한글은 Pretendard. 날짜, 페이스, 달성률처럼 강조하는 숫자와 영문은 `num` 클래스(Barlow Condensed).
- `text-page` 24 · `text-title` 17 · `text-body` 16 · `text-memo` 15 · `text-small` 14 · `text-badge` 13
- `text-sub`은 크기가 아니라 색이다. 작은 글자는 `text-small`.
- 입력칸은 늘 16px (아이폰 자동 확대 방지).

## 모양

- `rounded-card` 12 · `rounded-control` 10 · `rounded-inner` 8 · `rounded-sheet` 20
- 배지는 `rounded-full`이고 누를 수 없다. 누르는 것은 Button, LinkButton, Chip, Segment.
- 누르는 영역은 높이 44px 이상.

## 문구

`docs/ux-writing-guide.md`를 따른다. 확인 창의 왼쪽 버튼은 "닫기".
