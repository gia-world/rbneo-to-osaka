"use server";

import { redirect } from "next/navigation";
import { errorMessage } from "@/lib/db-errors";
import { isValidName, NAME_RULE, WAIT_STILL } from "@/lib/join";
import { createClient } from "@/lib/supabase/server";

/** 승인된 사람이 이름을 확인하고 들어온다. 실패하면 화면에 보여줄 문구를 돌려준다. */
export async function joinApproved(name: string): Promise<string> {
  const trimmed = name.trim();
  if (!isValidName(trimmed)) return NAME_RULE;
  const supabase = await createClient();
  const { data: role, error } = await supabase.rpc("join_approved", { p_name: trimmed });
  if (error) return errorMessage(error);
  // 멤버로 승인됐으면 색을 고른 뒤 위클리로 간다. 코치·스탭은 바로 위클리.
  redirect(role === "member" ? "/join/color" : "/week");
}

/** 승인 대기 화면의 "다시 확인하기". 승인됐거나 이미 들어왔으면 /join이 다음 단계로 보낸다. */
export async function recheckApproval(): Promise<string> {
  const supabase = await createClient();
  const [{ data: role }, { data: approval }] = await Promise.all([
    supabase.rpc("my_role"),
    supabase.rpc("my_approval"),
  ]);
  if (role || approval) redirect("/join");
  return WAIT_STILL;
}
