"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, LinkButton } from "./Button";
import { ErrorText } from "./Message";

const START_FAILED = "카카오 로그인을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.";

/**
 * 카카오로 로그인하고 next로 돌아온다. 성공하면 카카오 화면으로 넘어가고, 실패하면 오류 문구를 돌려준다.
 * switchAccount면 지금 로그인을 끊고, 카카오에서도 계정을 다시 고르게 한다 (prompt=login).
 */
async function startKakaoLogin(next: string, switchAccount = false): Promise<string> {
  const supabase = createClient();
  if (switchAccount) await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "kakao",
    options: {
      redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      ...(switchAccount && { queryParams: { prompt: "login" } }),
    },
  });
  return error ? START_FAILED : "";
}

/**
 * 노란 카카오 로그인 버튼.
 * hint는 버튼 위, footnote는 버튼 아래 가운데 작은 안내.
 */
export function KakaoLoginButton({
  next,
  label = "카카오로 시작하기",
  hint,
  footnote,
}: {
  next: string;
  label?: string;
  /** 버튼 위 안내 ("이미 가입했다면 로그인만 하면 돼요") */
  hint?: string;
  /** 버튼 아래 안내 ("처음이라면 로그인한 뒤 승인을 기다려 주세요.") */
  footnote?: string;
}) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setIsPending(true);
    setError("");
    const message = await startKakaoLogin(next);
    if (message) {
      setIsPending(false);
      setError(message);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error && <ErrorText>{error}</ErrorText>}
      {hint && <p className="text-center text-small text-sub">{hint}</p>}
      <Button full variant="kakao" onClick={start} disabled={isPending}>
        {label}
      </Button>
      {footnote && <p className="mt-0.5 text-center text-small text-sub">{footnote}</p>}
    </div>
  );
}

/** 지금 로그인을 끊고 다른 카카오 계정으로 로그인하는 글자 버튼. */
export function SwitchKakaoAccountButton({ next, label }: { next: string; label: string }) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setIsPending(true);
    setError("");
    const message = await startKakaoLogin(next, true);
    if (message) {
      setIsPending(false);
      setError(message);
    }
  }

  return (
    <>
      {error && <ErrorText>{error}</ErrorText>}
      <LinkButton tone="sub" onClick={start} disabled={isPending}>
        {label}
      </LinkButton>
    </>
  );
}
