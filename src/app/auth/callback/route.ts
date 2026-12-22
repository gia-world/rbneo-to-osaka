import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * 카카오 로그인에서 돌아오는 곳. 받은 code로 세션을 만들고 next(보통 /join)로 보낸다.
 * next는 이 사이트 안의 경로만 받는다.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/week";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/week";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  const back = new URL(next, origin);
  back.searchParams.set("login", "failed");
  return NextResponse.redirect(back);
}
