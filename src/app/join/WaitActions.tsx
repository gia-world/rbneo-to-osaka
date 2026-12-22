"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { SwitchKakaoAccountButton } from "@/components/KakaoLoginButton";
import { RECHECK_LABEL, SWITCH_ACCOUNT_LABEL } from "@/lib/join";
import { recheckApproval } from "./actions";

/** 승인 대기 화면 아래: 다시 확인하기, 다른 카카오 계정으로 로그인 */
export function WaitActions() {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-center gap-1">
      {message && (
        <p role="status" className="mb-2 self-start text-small text-sub">
          {message}
        </p>
      )}
      <Button
        full
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setMessage("");
            setMessage(await recheckApproval());
          })
        }
      >
        {isPending ? "확인하는 중" : RECHECK_LABEL}
      </Button>
      <SwitchKakaoAccountButton next="/join" label={SWITCH_ACCOUNT_LABEL} />
    </div>
  );
}
