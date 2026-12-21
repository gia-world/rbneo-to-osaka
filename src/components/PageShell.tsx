import type { ReactNode } from "react";
import type { SeasonMode } from "@/lib/season";
import type { Role } from "@/lib/types";
import { BottomNav, type Tab } from "./BottomNav";
import { Notice } from "./Message";
import { SeasonProvider } from "./Season";

/**
 * 모든 화면의 틀: Header, Body, BottomNav. 기능이 늘면 Body 안에 조각만 더한다.
 * mode는 lib/season의 seasonMode(today): 대회가 끝나면 보기만 되고, 3월이 지나면 닫힌다.
 */
export function PageShell({
  role,
  activeTab,
  query,
  header,
  mode = "open",
  children,
}: {
  role: Role;
  activeTab?: Tab;
  query?: string;
  header: ReactNode;
  mode?: SeasonMode;
  children: ReactNode;
}) {
  if (mode === "closed") {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <h1 className="text-page font-bold">훈련 인증 보드가 닫혔어요</h1>
          <p className="text-sub">오사카 마라톤까지 함께해 주셔서 고마워요.</p>
        </main>
      </div>
    );
  }

  return (
    <SeasonProvider mode={mode}>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-24">
        <header className="border-b border-hair px-5 pt-3 pb-4">{header}</header>
        <main className="flex flex-1 flex-col gap-3 px-4 py-4">
          {mode === "readOnly" && (
            <Notice>대회가 끝나서 3월 31일까지 기록을 볼 수만 있어요.</Notice>
          )}
          {children}
        </main>
        <BottomNav role={role} active={activeTab} query={query} readOnly={mode === "readOnly"} />
      </div>
    </SeasonProvider>
  );
}
