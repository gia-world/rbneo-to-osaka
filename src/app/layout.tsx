import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./globals.css";
import { LeaveGuardProvider } from "@/components/LeaveGuard";
import { FlashProvider } from "@/lib/flash";

export const metadata: Metadata = {
  title: "훈련 인증 보드",
  description: "MIZUNO RB-NEO 러닝클래스의 훈련과 숙제를 함께 확인하고 인증해요",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <FlashProvider>
          <LeaveGuardProvider>{children}</LeaveGuardProvider>
        </FlashProvider>
      </body>
    </html>
  );
}
