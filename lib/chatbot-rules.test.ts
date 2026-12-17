import { describe, expect, it } from "vitest";
import { buildInstructions, loadStoreInfo } from "./chatbot-rules";

describe("챗봇 지시문", () => {
  it("대표번호·영업시간·'지어내지 않는다' 규칙이 들어 있다", () => {
    const text = buildInstructions("테스트 문서");
    expect(text).toContain("1600-0537");
    expect(text).toContain("10:00~19:00");
    expect(text).toContain("지어내지 않는다");
    expect(text).toContain("정확한 확인이 필요합니다");
  });

  it("추천할 때 매장 이름을 밝히고 내부 사정은 말하지 않는 규칙이 들어 있다", () => {
    const text = buildInstructions("테스트 문서");
    expect(text).toContain("반드시 취급 매장 이름");
    expect(text).toContain("준비 중");
  });

  it("영업시간에 연중무휴를 함께 말하고, 가능 여부 질문은 되묻지 않는 규칙이 들어 있다", () => {
    const text = buildInstructions("테스트 문서");
    expect(text).toContain('반드시 "연중무휴"도 함께 말한다');
    expect(text).toContain("위 두 경우가 아니면 되묻지 않고 바로 답한다");
  });

  it("실제 매장 정보 문서 내용이 지시문에 들어간다", async () => {
    const storeInfo = await loadStoreInfo();
    const text = buildInstructions(storeInfo);
    expect(text).toContain("청원가구마을");
    expect(text).toContain("아진인테리어가구");
  });
});
