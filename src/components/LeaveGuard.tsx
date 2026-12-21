"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { ConfirmSheet } from "./ConfirmSheet";

type Guard = {
  /** 쓰던 내용이 있는 화면이 켜고 끈다. */
  setBlocked: (blocked: boolean) => void;
  /** 쓰던 내용이 있으면 확인 창을 띄우고, 없으면 바로 이동한다. */
  leave: (href: string) => void;
  isBlocked: () => boolean;
};

const GuardContext = createContext<Guard>({
  setBlocked: () => {},
  leave: () => {},
  isBlocked: () => false,
});

/** 쓰던 내용이 있을 때 다른 화면으로 나가면 확인 창을 띄운다. */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const blocked = useRef(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    // 새로고침이나 탭 닫기는 브라우저 기본 확인 창을 쓴다.
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (blocked.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const guard = useMemo<Guard>(
    () => ({
      setBlocked: (value) => {
        blocked.current = value;
      },
      leave: (href) => {
        if (blocked.current) setPendingHref(href);
        else router.push(href);
      },
      isBlocked: () => blocked.current,
    }),
    [router],
  );

  return (
    <GuardContext value={guard}>
      {children}
      {pendingHref && (
        <ConfirmSheet
          title="쓰던 내용이 있어요"
          body="지금 나가면 쓰던 내용이 사라져요."
          confirmLabel="나가기"
          onClose={() => setPendingHref(null)}
          onConfirm={() => {
            blocked.current = false;
            setPendingHref(null);
            router.push(pendingHref);
          }}
        />
      )}
    </GuardContext>
  );
}

/** 화면에서 쓰던 내용이 있는지 알린다. 화면을 떠나면 저절로 풀린다. */
export function useLeaveGuard(isDirty: boolean) {
  const { setBlocked } = use(GuardContext);
  useEffect(() => {
    setBlocked(isDirty);
    return () => setBlocked(false);
  }, [isDirty, setBlocked]);
}

/** 버튼에서 다른 화면으로 갈 때 (뒤로). */
export function useLeave(): Guard["leave"] {
  return use(GuardContext).leave;
}

/** 앱 안의 모든 링크. 쓰던 내용이 있으면 확인 창을 거친다. */
export function AppLink({
  href,
  onNavigate,
  ...props
}: ComponentProps<typeof Link> & { href: string }) {
  const { isBlocked, leave } = use(GuardContext);
  const handle = useCallback<NonNullable<ComponentProps<typeof Link>["onNavigate"]>>(
    (e) => {
      onNavigate?.(e);
      if (isBlocked()) {
        e.preventDefault();
        leave(href);
      }
    },
    [href, isBlocked, leave, onNavigate],
  );
  return <Link href={href} onNavigate={handle} {...props} />;
}
