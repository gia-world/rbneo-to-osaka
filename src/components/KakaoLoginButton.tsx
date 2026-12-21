"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "./Button";
import { ErrorText } from "./Message";

/** 카카오로 로그인하고 next(초대 링크)로 돌아온다. */
export function KakaoLoginButton({ next }: { next: string }) {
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
      <Button full variant="kakao" onClick={start} disabled={isPending}>
        카카오로 시작하기
      </Button>
    </div>
  );
}
