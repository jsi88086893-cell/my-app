import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "아진디자인 상담",
  description: "아진인테리어가구·삼익가구·홍대홈루가레스 매장 상담 챗봇",
};

// 휴대폰 화면 폭에 맞춰 보이도록 설정한다.
// viewportFit "cover": 아이폰 아래 막대 영역까지 화면을 쓰고, 입력칸은 page.tsx에서 그만큼 띄운다.
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
