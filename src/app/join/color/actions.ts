"use server";

import { redirect } from "next/navigation";
import { errorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

/** 색을 고르고 위클리로 간다. 실패하면 화면에 보여줄 문구를 돌려준다. */
export async function chooseColor(color: number): Promise<string> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("choose_color", { p_color: color });
  if (error) return errorMessage(error);
  redirect("/week");
}
