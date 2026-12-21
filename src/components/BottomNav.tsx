import { cx } from "@/lib/cx";
import { AppLink } from "./LeaveGuard";
import type { Role } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

const TABS = {
  week: { href: "/week", label: "위클리", icon: "week" },
  month: { href: "/month", label: "먼슬리", icon: "month" },
  record: { href: "/record", label: "기록 올리기", icon: "plus" },
  mine: { href: "/mine", label: "내 기록", icon: "user" },
  homework: { href: "/homework", label: "숙제 관리", icon: "sheet" },
} as const satisfies Record<string, { href: string; label: string; icon: IconName }>;

export type Tab = keyof typeof TABS;

/** 위클리와 먼슬리는 누구에게나 같은 자리에 둔다. */
const TABS_BY_ROLE: Record<Role, readonly Tab[]> = {
  member: ["week", "month", "record", "mine"],
  coach: ["week", "month", "homework"],
  staff: ["week", "month"],
};

export function BottomNav({
  role,
  active,
  query = "",
  readOnly = false,
}: {
  role: Role;
  active?: Tab;
  /** 확인용 설정(?as=, ?today=)을 다른 화면에도 이어 붙인다. */
  query?: string;
  /** 보기 전용이면 기록 올리기와 숙제 관리를 뺀다. */
  readOnly?: boolean;
}) {
  const tabs = TABS_BY_ROLE[role].filter(
    (key) => !readOnly || (key !== "record" && key !== "homework"),
  );
  return (
    <nav
      aria-label="메뉴"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-hair bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col px-2 py-1.5">
        {tabs.map((key) => {
          const tab = TABS[key];
          const isActive = key === active;
          return (
            <AppLink
              key={key}
              href={tab.href + query}
              // 아래 탭은 데이터까지 미리 받아 둔다 (배포에서만). 누르면 바로 바뀐다.
              prefetch
              aria-current={isActive ? "page" : undefined}
              className={cx(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 text-small",
                isActive ? "font-bold text-accent" : "font-medium text-sub",
              )}
            >
              <Icon name={tab.icon} />
              {tab.label}
            </AppLink>
          );
        })}
      </div>
    </nav>
  );
}
