import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDateString, todayInSeoul } from "@/lib/dates";
import { seasonMode } from "@/lib/season";

/**
 * 4월 1일부터는 모든 화면을 닫힘 화면으로 바꾼다.
 * 그 전에는 요청마다 Supabase 로그인 세션을 새로 고쳐 쿠키에 담는다.
 * 서버 컴포넌트는 쿠키를 쓸 수 없어서 여기서 갱신한다. 권한 판단은 하지 않는다 (화면과 RLS가 한다).
 */
export async function proxy(request: NextRequest) {
  // 4월 1일부터는 어느 주소로 들어와도 닫힘 화면 하나만 보여준다. 데이터를 읽기 전에 막는다.
  if (isClosed(request) && request.nextUrl.pathname !== "/closed") {
    return NextResponse.rewrite(new URL("/closed", request.url));
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // 로그인 쿠키가 없으면 갱신할 것도 없다.
  if (!url || !key || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  // getClaims()는 세션이 끝나 가면 새로 고치고, 비대칭 서명 키면 Auth 서버를 거치지 않는다.
  await supabase.auth.getClaims();
  return response;
}

/** 개발 중에는 ?today=로 날짜를 바꿔 확인한다 (lib/viewer와 같다). */
function isClosed(request: NextRequest): boolean {
  const param = request.nextUrl.searchParams.get("today");
  const today =
    process.env.NODE_ENV !== "production" && isDateString(param) ? param : todayInSeoul();
  return seasonMode(today) === "closed";
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sample/|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
