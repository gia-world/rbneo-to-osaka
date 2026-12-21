"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { ColorPicker } from "@/components/ColorPicker";
import { ErrorText } from "@/components/Message";
import type { MemberColor } from "@/lib/types";
import { chooseColor } from "./actions";

/** preview면 (개발 중 로그인 전) 저장하지 않고 위클리로 넘어간다. */
export function ColorForm({
  choices,
  preview,
}: {
  choices: readonly { color: MemberColor; taken: boolean }[];
  preview: boolean;
}) {
  const router = useRouter();
  const [color, setColor] = useState<MemberColor | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit() {
    if (!color) return setError("색을 하나 골라 주세요.");
    if (preview) return router.push("/week");
    startTransition(async () => {
      const message = await chooseColor(color);
      setError(message);
      // 다른 멤버가 먼저 골랐으면 남은 색을 다시 보여준다.
      setColor(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ColorPicker
        choices={choices}
        value={color}
        onChange={(next) => {
          setColor(next);
          setError("");
        }}
      />
      {error && <ErrorText>{error}</ErrorText>}
      <Button full onClick={submit} disabled={isPending}>
        {isPending ? "저장하는 중" : "이 색으로 시작하기"}
      </Button>
    </div>
  );
}
