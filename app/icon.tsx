import { renderAppIcon } from "@/lib/app-icon";

// 안드로이드 홈 화면·브라우저 탭용 아이콘. 192·512 두 크기를 만든다. (주소: /icon/192, /icon/512)
export function generateImageMetadata() {
  return [
    { id: "192", size: { width: 192, height: 192 }, contentType: "image/png" },
    { id: "512", size: { width: 512, height: 512 }, contentType: "image/png" },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return renderAppIcon(Number(await id));
}
