import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { buildInstructions, loadStoreInfo } from "@/lib/chatbot-rules";

// 기본 모델: 빠르고 저렴한 모델. .env의 OPENAI_MODEL로 바꿀 수 있다.
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

// 화면에서 보낸 대화를 받아, 매장 정보와 규칙을 붙여 OpenAI에 보내고 답을 글자 단위로 돌려준다.
// OpenAI 키(OPENAI_API_KEY)는 .env에서 자동으로 읽으며, 이 서버 코드에서만 쓰인다.
export async function POST(request: Request) {
  const { messages }: { messages: UIMessage[] } = await request.json();

  const instructions = buildInstructions(await loadStoreInfo());

  const result = streamText({
    model: openai(MODEL),
    instructions,
    messages: await convertToModelMessages(messages),
    // 응답이 없으면 기다리지 않고 오류로 끝내서 화면에 안내 문구가 나오게 한다.
    // 첫 글자까지 15초, 전체 답변은 60초가 넘으면 중단한다.
    timeout: { firstChunkMs: 15_000, totalMs: 60_000 },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
