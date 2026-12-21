import { Icon } from "./Icon";
import { AppLink } from "./LeaveGuard";

/** 헤더 왼쪽 위 "뒤로". 쓰던 내용이 있으면 확인 창을 거친다. */
export function BackLink({ href, label = "뒤로" }: { href: string; label?: string }) {
  return (
    <AppLink href={href} className="-ml-1 flex min-h-11 items-center gap-1 font-semibold">
      <Icon name="left" size={20} weight={2.5} />
      {label}
    </AppLink>
  );
}
