"use server";

import { errorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

/** 색을 고른다. 실패하면 화면에 보여줄 문구를, 성공하면 빈 문자열을 돌려준다 (이동은 화면에서). */
export async function chooseColor(color: number): Promise<string> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("choose_color", { p_color: color });
  return error ? errorMessage(error) : "";
}
