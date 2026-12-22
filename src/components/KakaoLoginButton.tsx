"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "./Button";
import { ErrorText } from "./Message";

/**
 * 카카오로 로그인하고 next로 돌아온다.
 * 처음 가입은 "카카오로 시작하기", 이미 가입한 사람이 다시 들어올 때는 label로 문구를 바꾼다.
 */
export function KakaoLoginButton({
  next,
  label = "카카오로 시작하기",
  hint,
}: {
  next: string;
  label?: string;
  /** 버튼 위 가운데 작은 안내 ("이미 가입했다면 로그인만 하면 돼요") */
  hint?: string;
}) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setIsPending(true);
    setError("");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "kakao",
      options: {
        redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    // 성공하면 카카오 화면으로 넘어간다.
    if (error) {
      setIsPending(false);
      setError("카카오 로그인을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error && <ErrorText>{error}</ErrorText>}
      {hint && <p className="text-center text-small text-sub">{hint}</p>}
      <Button full variant="kakao" onClick={start} disabled={isPending}>
        {label}
      </Button>
    </div>
  );
}
