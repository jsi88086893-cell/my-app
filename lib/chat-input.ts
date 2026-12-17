import type { UIMessage } from "ai";

// 공개 주소라서 요금이 과하게 나오지 않도록 거는 제한값
export const LIMITS = {
  maxQuestionLength: 500, // 질문 1개 최대 글자 수
  maxMessages: 20, // AI에 보내는 최근 대화 개수 (나머지 앞부분은 잘라 냄)
  maxOutputTokens: 600, // 답변 1개 최대 길이
  requestsPerMinute: 10, // 한 사람(IP)당 1분에 보낼 수 있는 질문 수
};

// 화면에서 온 대화가 올바른지 검사하고, 소비자 글과 챗봇 답변의 글자만 남긴다.
// system 같은 다른 역할이나 글자가 아닌 내용은 받지 않는다. 잘못되면 null.
export function sanitizeMessages(input: unknown): UIMessage[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;

  const cleaned: UIMessage[] = [];
  for (const message of input.slice(-LIMITS.maxMessages)) {
    if (typeof message !== "object" || message === null) return null;
    const { id, role, parts } = message as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") return null;
    if (!Array.isArray(parts)) return null;

    const text = parts
      .filter(
        (p): p is { type: "text"; text: string } =>
          typeof p === "object" &&
          p !== null &&
          (p as { type?: unknown }).type === "text" &&
          typeof (p as { text?: unknown }).text === "string",
      )
      .map((p) => p.text)
      .join("");

    if (
      role === "user" &&
      (text.trim() === "" || text.length > LIMITS.maxQuestionLength)
    ) {
      return null;
    }

    cleaned.push({
      id: typeof id === "string" ? id : crypto.randomUUID(),
      role,
      parts: [{ type: "text", text: text.slice(0, 4_000) }],
    });
  }

  // 마지막은 반드시 소비자의 질문이어야 한다.
  if (cleaned.at(-1)?.role !== "user") return null;
  return cleaned;
}

// 한 사람당 요청 횟수 기록. 서버 메모리에만 잠시 두고 1분이 지나면 버린다.
// (Vercel은 서버가 여러 대일 수 있어 정확한 제한은 아니고, 과한 사용을 줄이는 1차 방어)
const recentRequests = new Map<string, number[]>();

export function isRateLimited(ip: string, now = Date.now()): boolean {
  const windowStart = now - 60_000;
  const times = (recentRequests.get(ip) ?? []).filter((t) => t > windowStart);
  times.push(now);
  recentRequests.set(ip, times);
  if (recentRequests.size > 5_000) {
    for (const [key, list] of recentRequests) {
      if (list.every((t) => t <= windowStart)) recentRequests.delete(key);
    }
  }
  return times.length > LIMITS.requestsPerMinute;
}
