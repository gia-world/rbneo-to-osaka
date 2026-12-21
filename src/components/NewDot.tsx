/** 새 코치 코멘트가 있다는 작은 점 (위클리 내 카드, 내 기록 카드). 열어 보면 사라진다. */
export function NewDot() {
  return (
    <span className="inline-flex shrink-0 items-center">
      <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
      <span className="sr-only">새 코치 코멘트</span>
    </span>
  );
}
