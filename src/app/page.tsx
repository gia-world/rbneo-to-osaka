import { redirect } from "next/navigation";

// 첫 화면은 위클리
export default function Home() {
  redirect("/week");
}
