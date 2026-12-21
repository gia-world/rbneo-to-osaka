import type { ReactNode } from "react";
import type { SeasonMode } from "@/lib/season";
import type { Role } from "@/lib/types";
import { BottomNav, type Tab } from "./BottomNav";
import { IntroScreen } from "./IntroScreen";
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
      <main className="flex flex-1 flex-col">
        <IntroScreen
          title="훈련 인증 보드가 닫혔어요"
          body="오사카 마라톤까지 함께해 주셔서 고마워요."
        />
      </main>
    );
  }

  return (
    <SeasonProvider mode={mode}>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-24">
        <header className="border-b border-hair px-5 pt-3 pb-4">{header}</header>
        <main className="flex flex-1 flex-col gap-3 px-4 py-4">{children}</main>
        <BottomNav role={role} active={activeTab} query={query} readOnly={mode === "readOnly"} />
      </div>
    </SeasonProvider>
  );
}
