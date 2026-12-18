import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_KR } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans_KR({ variable: "--font-sans", weight: ["400", "500", "700"], preload: false });
const mono = IBM_Plex_Mono({ variable: "--font-mono", weight: ["500", "600"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "D-Day — 언제 나갈 수 있을까",
  description: "모은 돈·월급·지출로 퇴사 후 버틸 기간과 추천 퇴사일을 계산해요. 저장하기 전까지 입력은 브라우저에만 있어요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
