import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.slampick.com"),
  title: "SLAM PICK — 사러 가게 만드는 인플루언서 광고",
  description:
    "예산을 넣으면 집행 가능한 슬롯 조합이 나옵니다. OWM 약국 매대와 연결된 인플루언서 콘텐츠를 슬롯 단위로 신청하세요.",
  openGraph: {
    title: "SLAM PICK — 사러 가게 만드는 인플루언서 광고",
    description:
      "OWM 방문 · 약사 신뢰형 · 피부과 연계 · 시딩. 4개 유형을 슬롯 단위로, 예산에 맞춰 바로 신청합니다.",
    type: "website",
    locale: "ko_KR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        {/* 본문용 산세리프 */}
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* 디스플레이용 명조 + 데이터용 모노 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
