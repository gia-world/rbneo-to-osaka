import { IntroScreen } from "@/components/IntroScreen";
import { CLOSED_SCREEN } from "@/lib/season";

/** 4월 1일부터 proxy가 모든 주소를 이 화면으로 바꿔 보여준다 (초대 링크 포함). */
export default function ClosedPage() {
  return (
    <main className="flex flex-1 flex-col">
      <IntroScreen {...CLOSED_SCREEN} />
    </main>
  );
}
