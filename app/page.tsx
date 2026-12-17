"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";

// 첫 화면에 보여 줄 자주 묻는 질문 버튼 (누르면 그 질문이 바로 보내진다)
const QUICK_QUESTIONS = [
  { label: "🕙 영업시간", question: "영업시간이 어떻게 돼요?" },
  { label: "📍 위치·주차", question: "매장 위치와 주차가 어떻게 되나요?" },
  { label: "☕ 카페 창업 상담", question: "카페 창업 상담을 받고 싶어요" },
  { label: "🛋️ 제품 추천", question: "가구 추천해 주세요" },
];

// 휴대폰 기준 채팅 화면: 위(매장 이름·대표번호) / 가운데(대화) / 아래(입력칸)
// 대화는 이 창을 열어 둔 동안만 기억하고, 어디에도 저장하지 않는다.
export default function ChatPage() {
  const [input, setInput] = useState("");
  // 시간 초과·연결 끊김처럼 "오류"가 아닌 "중단"으로 끝난 답변도 안내하기 위한 표시
  const [stopped, setStopped] = useState(false);
  const { messages, sendMessage, status } = useChat({
    onFinish: ({ isAbort, isDisconnect, isError }) => {
      if (isAbort || isDisconnect || isError) setStopped(true);
    },
  });
  const bottomRef = useRef<HTMLDivElement>(null);

  const isBusy = status === "submitted" || status === "streaming";
  // 마지막 질문에 답 글자가 하나도 오지 않았는지 (시간 초과 등으로 중단된 경우)
  const last = messages.at(-1);
  const noAnswer =
    last !== undefined &&
    (last.role === "user" ||
      !last.parts.some((p) => p.type === "text" && p.text.trim() !== ""));
  const showErrorNotice =
    status === "error" || (!isBusy && (stopped || noAnswer));

  // 새 글자가 나올 때마다 대화 맨 아래로 스크롤한다.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    setStopped(false);
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col bg-white text-zinc-900">
      {/* 맨 위: 매장 이름과 대표번호 */}
      <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <h1 className="text-lg font-bold">아진디자인 상담</h1>
        <a
          href="tel:16000537"
          className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium text-zinc-700"
        >
          📞 1600-0537
        </a>
      </header>

      {/* 가운데: 대화 말풍선 */}
      {/* role="log"·aria-live: 화면 읽기 기능이 새 답변을 소리 내어 읽어 준다 */}
      <main
        role="log"
        aria-live="polite"
        aria-label="상담 대화"
        className="flex-1 space-y-3 overflow-y-auto bg-zinc-50 px-4 py-4"
      >
        <Bubble role="assistant">
          안녕하세요, 아진디자인입니다. 영업시간, 위치, 제품 추천 등 궁금한 점을
          편하게 물어보세요.
        </Bubble>

        {/* 대화를 시작하기 전에만 자주 묻는 질문 버튼을 보여 준다 */}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {QUICK_QUESTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => send(item.question)}
                className="rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 active:bg-zinc-100"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {messages.map((message) => {
          const text = message.parts
            .map((part) => (part.type === "text" ? part.text : ""))
            .join("");
          // 중단돼서 글자가 없는 답변은 빈 말풍선으로 보이지 않게 한다.
          if (text.trim() === "") return null;
          return (
            <Bubble key={message.id} role={message.role}>
              {/* 챗봇 답변 속 전화번호는 눌러서 바로 걸 수 있게 한다. (소비자가 쓴 글은 그대로 둔다) */}
              {message.role === "assistant" ? linkPhoneNumbers(text) : text}
            </Bubble>
          );
        })}

        {status === "submitted" && (
          <Bubble role="assistant">
            <span className="text-zinc-400">답변을 준비하고 있어요…</span>
          </Bubble>
        )}

        {/* AI 서비스가 멈추거나 응답이 없을 때 보여 주는 안내 */}
        {showErrorNotice && (
          <Bubble role="assistant">
            <span role="alert">
              잠시 후 다시 시도해 주세요. 급하시면{" "}
              <a href="tel:16000537" className="font-semibold underline">
                1600-0537
              </a>
              (10:00~19:00)로 연락 주세요.
            </span>
          </Bubble>
        )}

        <div ref={bottomRef} />
      </main>

      {/* 맨 아래: 질문 입력칸과 보내기 버튼 */}
      <form
        // 아이폰 아래 막대에 입력칸이 가리지 않도록 그 높이만큼 아래 여백을 더한다.
        className="flex gap-2 border-t border-zinc-200 bg-white px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          aria-label="질문 입력"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 px-4 py-2 text-base outline-none focus:border-zinc-500"
          value={input}
          maxLength={500}
          placeholder="궁금한 점을 입력하세요"
          onChange={(e) => setInput(e.currentTarget.value)}
        />
        <button
          type="submit"
          disabled={isBusy || !input.trim()}
          className="rounded-full bg-zinc-900 px-4 py-2 text-base font-medium text-white disabled:bg-zinc-300"
        >
          보내기
        </button>
      </form>
    </div>
  );
}

// 글 속의 전화번호(예: 1600-0537, 043-123-4567)를 눌러서 전화 거는 링크로 바꾼다.
const PHONE_PATTERN = /(\d{2,4}-\d{3,4}-\d{4}|1\d{3}-\d{4})/g;

function linkPhoneNumbers(text: string): React.ReactNode[] {
  return text.split(PHONE_PATTERN).map((piece, i) =>
    // split에 괄호 묶음을 쓰면 홀수 번째 조각이 전화번호다.
    i % 2 === 1 ? (
      <a
        key={i}
        href={`tel:${piece.replace(/-/g, "")}`}
        className="font-semibold text-blue-700 underline"
      >
        📞 {piece}
      </a>
    ) : (
      piece
    ),
  );
}

// 말풍선 하나: 소비자는 오른쪽, 챗봇은 왼쪽
function Bubble({
  role,
  children,
}: {
  role: string;
  children: React.ReactNode;
}) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-[15px] leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-zinc-900 text-white"
            : "rounded-bl-sm border border-zinc-200 bg-white"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
