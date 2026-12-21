# 훈련 인증 보드

MIZUNO RB-NEO 러닝클래스(멤버 6명, 코치, 스탭)의 주간 숙제를 확인하고 인증하는 웹앱.
오사카 마라톤 2027까지 12주만 쓴다. 기획은 Notion "앱 기획"의 기획 페이지가 기준이다.

## 코드를 쓰기 전에

- Next.js 16은 이전 버전과 다르다. `node_modules/next/dist/docs/`에서 해당 문서를 먼저 읽는다.
- `DESIGN.md`와 `docs/ux-writing-guide.md`를 읽는다.

## 만드는 순서

1. 필요한 모양이 `src/components`에 있는지 `/ui`에서 먼저 본다.
2. 없으면 공통 컴포넌트로 만들고 `/ui`에 추가한 뒤 화면에서 쓴다.
3. 같은 모양이 두 번 나오면 컴포넌트로 뺀다.

## 규칙

- 화면은 `PageShell`(Header, Body, BottomNav) 안에 조각을 더하는 방식으로 만든다.
- 달성률, 날짜, 상태 계산은 `src/lib`에 두고 테스트를 쓴다. 컴포넌트 안에서 계산하지 않는다.
- 권한은 화면에서 숨기는 것으로 끝내지 않고 DB 규칙(RLS)으로도 막는다.
- 끝내기 전에 `npm run typecheck && npm run lint && npm test && npm run format:check && npm run build`.
