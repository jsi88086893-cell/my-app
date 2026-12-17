import type { MetadataRoute } from "next";

// 휴대폰 "홈 화면에 추가" 때 쓰는 앱 정보.
// 홈 화면 아이콘으로 열면 주소창 없이 앱처럼 전체 화면으로 열린다. (앱스토어 앱은 아님)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "아진디자인 상담",
    short_name: "아진디자인",
    description: "아진인테리어가구·삼익가구·홍대홈루가레스 매장 상담 챗봇",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
