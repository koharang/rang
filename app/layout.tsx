import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "새앙토끼 - AI 문제 생성기",
  description: "틀린 문제를 사진으로 업로드하면 AI가 비슷한 유형의 문제를 만들어 드립니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
