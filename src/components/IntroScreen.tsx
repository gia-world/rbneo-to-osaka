import type { ReactNode } from "react";

/**
 * 아래 메뉴 없이 클래스 이름과 큰 제목만 두는 화면 (초대 링크, 멤버 자리 마감, 사용 종료).
 * action은 아래쪽에 붙는 큰 버튼. 화면에서는 main 안에 둔다.
 */
export function IntroScreen({
  title,
  body,
  note,
  action,
  brand = "MIZUNO RB-NEO",
}: {
  /** 클래스 이름 (DB의 app_settings.class_name) */
  brand?: string;
  title: string;
  body: string;
  /** 본문 아래 안내 상자 */
  note?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-6 pt-24 pb-10">
      <div>
        <p className="num text-[3.25rem] leading-none">{brand}</p>
        <h1 className="mt-3.5 mb-2 text-page font-bold">{title}</h1>
        <p className="text-sub">{body}</p>
        {note && <p className="mt-6 rounded-control bg-soft px-3 py-2.5 text-memo">{note}</p>}
      </div>
      {action}
    </div>
  );
}
