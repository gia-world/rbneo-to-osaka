import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import { AppLink } from "./LeaveGuard";

type Variant = "primary" | "soft" | "text" | "danger" | "kakao";

const VARIANT: Record<Variant, string> = {
  primary: "bg-accent font-bold text-white",
  soft: "bg-soft font-bold text-ink",
  text: "font-semibold text-sub",
  danger: "bg-danger font-bold text-white",
  /** 카카오 로그인 버튼에만 */
  kakao: "bg-kakao font-bold text-ink",
};

/** 앱의 모든 큰 버튼. danger는 삭제 확인 창에서만, kakao는 가입 첫 화면에서만 쓴다. */
export function Button({
  variant = "primary",
  full = false,
  className,
  ...props
}: { variant?: Variant; full?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "min-h-12 rounded-control px-4 text-center disabled:opacity-60",
        VARIANT[variant],
        full && "w-full",
        className,
      )}
    />
  );
}

/** Button과 같은 모양으로 다른 화면으로 넘어가는 링크. */
export function ButtonLink({
  href,
  variant = "primary",
  full = false,
  children,
}: {
  href: string;
  variant?: Variant;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <AppLink
      href={href}
      className={cx(
        "inline-flex min-h-12 items-center justify-center rounded-control px-6 text-center",
        VARIANT[variant],
        full && "w-full",
      )}
    >
      {children}
    </AppLink>
  );
}

/** LinkButton과 같은 모양으로 다른 화면으로 넘어가는 링크 (숙제 관리). */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <AppLink
      href={href}
      className="inline-flex min-h-11 items-center px-1 text-small font-semibold text-accent"
    >
      {children}
    </AppLink>
  );
}

/** 헤더나 카드 안에 놓는 글자 버튼 (수정, 삭제, 숙제 관리). */
export function LinkButton({
  tone = "accent",
  className,
  ...props
}: { tone?: "accent" | "danger" | "sub" } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "min-h-11 px-1 text-small font-semibold",
        tone === "danger" ? "text-danger" : tone === "sub" ? "text-sub" : "text-accent",
        className,
      )}
    />
  );
}

/** 바텀시트와 사진 크게 보기의 오른쪽 위 X. 글자색을 따라가서 어두운 배경에서도 쓴다. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="닫기"
      onClick={onClick}
      className="-my-1.5 -mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-inner"
    >
      <Icon name="close" weight={2.2} />
    </button>
  );
}
