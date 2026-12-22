import { redirect } from "next/navigation";

/**
 * 예전 초대 링크 (/join/{code}). 초대 링크는 모두 쓰지 않고 관리자 승인으로 가입하므로,
 * 어떤 코드로 들어와도 로그인 화면(/join)으로 보낸다. 카카오 로그인 실패 표시는 이어 준다.
 */
export default async function OldInvitePage(props: PageProps<"/join/[code]">) {
  const params = await props.searchParams;
  redirect(params.login === "failed" ? "/join?login=failed" : "/join");
}
