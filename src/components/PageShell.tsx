import type { ReactNode } from "react";
import type { Role } from "@/lib/types";
import { BottomNav, type Tab } from "./BottomNav";

/** 모든 화면의 틀: Header, Body, BottomNav. 기능이 늘면 Body 안에 조각만 더한다. */
export function PageShell({
  role,
  activeTab,
  query,
  header,
  children,
}: {
  role: Role;
  activeTab?: Tab;
  query?: string;
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-24">
      <header className="border-b border-hair px-5 pt-3 pb-4">{header}</header>
      <main className="flex flex-1 flex-col gap-3 px-4 py-4">{children}</main>
      <BottomNav role={role} active={activeTab} query={query} />
    </div>
  );
}
