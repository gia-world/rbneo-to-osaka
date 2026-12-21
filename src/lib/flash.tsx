"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

/** 다른 화면으로 넘어간 뒤 보여줄 안내. 화면이 바뀌어도 남도록 레이아웃에 둔다. */
type Flash = { flash: string | null; setFlash: (message: string | null) => void };

const FlashContext = createContext<Flash | null>(null);

export function FlashProvider({ children }: { children: ReactNode }) {
  const [flash, setFlash] = useState<string | null>(null);
  const value = useMemo(() => ({ flash, setFlash }), [flash]);
  return <FlashContext value={value}>{children}</FlashContext>;
}

export function useFlash(): Flash {
  const value = use(FlashContext);
  if (!value) throw new Error("FlashProvider 안에서만 쓸 수 있어요");
  return value;
}
