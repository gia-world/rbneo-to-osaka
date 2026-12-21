import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "./database.types";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — middleware refreshes the session instead.
          }
        },
      },
    },
  );
}

/**
 * getUser() always makes a network round-trip to Supabase Auth to validate
 * the session (unlike getSession(), which trusts the local cookie). Nearly
 * every layout and page calls this once for its own auth check, so without
 * memoizing, a single navigation into a nested route (e.g. an admin page
 * under admin/layout.tsx) fires it multiple times sequentially. cache()
 * dedupes those into one call per request.
 */
export const getAuthUser = cache(async () => {
  // 가입 화면처럼 카카오 프로필(user_metadata)이 필요한 곳에서만 쓴다.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * 화면마다 부르는 로그인 확인. 로그인한 사람의 id만 준다.
 * getClaims()는 서명 키가 비대칭이면 Auth 서버를 거치지 않고 JWT를 바로 검증한다
 * (대칭 키면 getUser()처럼 Auth 서버에 묻는다). 화면 이동마다 왕복 한 번을 줄인다.
 */
export const getAuthUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});
