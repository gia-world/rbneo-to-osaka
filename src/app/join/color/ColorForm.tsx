"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { ColorPicker } from "@/components/ColorPicker";
import { ErrorText } from "@/components/Message";
import { useFlash } from "@/lib/flash";
import type { ColorChoice } from "@/lib/class-data";
import type { MemberColor } from "@/lib/types";
import { chooseColor } from "./actions";

/** preview면 (개발 중 로그인 전) 저장하지 않고 위클리로 넘어간다. */
export function ColorForm({
  choices,
  preview,
}: {
  choices: readonly ColorChoice[];
  preview: boolean;
}) {
  const router = useRouter();
  const { setFlash } = useFlash();
  const [color, setColor] = useState<MemberColor | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit() {
    if (!color) return;
    const done = () => {
      setFlash("컬러를 정했어요. 함께 달려요!");
      router.push("/week");
    };
    if (preview) return done();
    startTransition(async () => {
      const message = await chooseColor(color);
      if (!message) return done();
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
      <Button full onClick={submit} disabled={!color || isPending}>
        {isPending ? "저장하는 중" : "시작하기"}
      </Button>
    </div>
  );
}
