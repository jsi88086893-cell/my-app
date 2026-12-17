import { renderAppIcon } from "@/lib/app-icon";

// 아이폰 "홈 화면에 추가" 때 쓰이는 아이콘 (180×180)
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(size.width);
}
