import { ImageResponse } from "next/og";

// 휴대폰 홈 화면에 보일 앱 아이콘 그림 (짙은 바탕 + 흰 말풍선 + "A")
// 그림 파일 없이 코드로 그려서, 크기만 바꿔 여러 아이콘을 만든다.
// 한글 글꼴은 아이콘 생성기에 기본으로 없어서 영문 "A"를 쓴다.
export function renderAppIcon(size: number) {
  const bubble = Math.round(size * 0.62);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#18181b",
        }}
      >
        <div
          style={{
            width: bubble,
            height: Math.round(bubble * 0.82),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffffff",
            borderRadius: Math.round(bubble * 0.28),
            borderBottomLeftRadius: Math.round(bubble * 0.06),
            color: "#18181b",
            fontSize: Math.round(bubble * 0.52),
            fontWeight: 700,
          }}
        >
          A
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
