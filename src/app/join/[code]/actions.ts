"use server";

import { redirect } from "next/navigation";
import { errorMessage } from "@/lib/db-errors";
import { isValidName, NAME_RULE } from "@/lib/join";
import { createClient } from "@/lib/supabase/server";

/** 이름을 확인하고 클래스에 들어간다. 실패하면 화면에 보여줄 문구를 돌려준다. */
export async function joinClass(code: string, name: string): Promise<string> {
  const trimmed = name.trim();
  if (!isValidName(trimmed)) return NAME_RULE;
  const supabase = await createClient();
  const { data: role, error } = await supabase.rpc("join_class", {
    p_code: code,
    p_name: trimmed,
  });
  if (error) return errorMessage(error);
  // 멤버는 색을 고른 뒤 위클리로 간다.
  redirect(role === "member" ? "/join/color" : "/week");
}
