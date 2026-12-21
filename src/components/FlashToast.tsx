"use client";

import { useEffect } from "react";
import { useSampleStore } from "@/lib/sample-store";
import { Toast } from "./Message";

const TOAST_MS = 2600;

/** 저장하고 다른 화면으로 넘어온 뒤 안내를 잠깐 보여준다. */
export function FlashToast() {
  const { flash, setFlash } = useSampleStore();

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [flash, setFlash]);

  return <Toast message={flash} />;
}
