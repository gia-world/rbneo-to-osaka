"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Field";
import { ErrorText } from "@/components/Message";
import { isValidName, NAME_RULE } from "@/lib/join";
import { joinClass } from "./actions";

/** 카카오 로그인 뒤 이름 확인. 카카오 이름이 규칙에 맞으면 미리 채워 둔다. */
export function JoinForm({ code, defaultName }: { code: string; defaultName: string }) {
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit() {
    if (!isValidName(name.trim())) return setError(NAME_RULE);
    startTransition(async () => {
      setError(await joinClass(code, name));
    });
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Input
        label="이름"
        placeholder="예: 김러너"
        value={name}
        autoComplete="name"
        onChange={(e) => {
          setName(e.target.value);
          setError("");
        }}
      />
      <p className="-mt-1 text-small text-sub">한글 2~4글자</p>
      {error && <ErrorText>{error}</ErrorText>}
      <Button full type="submit" disabled={isPending}>
        {isPending ? "들어가는 중" : "시작하기"}
      </Button>
    </form>
  );
}
