import { notFound } from "next/navigation";
import { UiGallery } from "./UiGallery";

/** 공통 컴포넌트 모음. 개발할 때만 열고, 배포에서는 없는 주소로 둔다. */
export default function UiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiGallery />;
}
