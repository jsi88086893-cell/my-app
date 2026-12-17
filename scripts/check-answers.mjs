// 테스트 질문 자동 점검 도구
// docs/test-questions.md의 질문 20개를 챗봇에 보내고, 답이 규칙에 맞는지와 첫 글자 속도(5초)를 확인한다.
//
// 쓰는 법:
//   npm run check                                   → 개발 서버(http://localhost:3000)를 1회 점검
//   npm run check -- https://주소 3                  → 해당 주소를 3회 점검
//   npm run check -- https://주소 3 --only=1,7,8,14   → 성공 기준 질문만 점검
//
// 요청 제한(1분 10개)에 걸리지 않도록 질문 사이에 6.5초씩 쉰다.

const args = process.argv.slice(2);
const BASE = (args.find((a) => a.startsWith("http")) || "http://localhost:3000").replace(/\/$/, "");
const RUNS = Number(args.find((a) => /^\d+$/.test(a)) || 1);
const ONLY = args.find((a) => a.startsWith("--only="))?.slice(7).split(",").map(Number);
const WAIT_MS = 6500;
const SPEED_LIMIT_MS = 5000;

const PHONE = "1600-0537";
const HOURS = "10:00~19:00";
const NO_INFO = "정확한 확인이 필요합니다";

// 모든 답변에 공통으로 적용하는 금지 표현 (내부 사정 노출, 시간 표기 바꾸기)
const FORBIDDEN = /문서|자료|준비 중|정리 중|오전 10시|오후 7시/;

const has = (...words) => (a) => words.every((w) => a.includes(w));
const startsNoInfo = (a) => a.trim().startsWith(NO_INFO);

// 질문 목록: turns = 차례로 보낼 질문, checks = 각 답변이 맞는지 확인하는 조건
const CASES = [
  { no: 1, label: "영업시간 (성공 기준 1)", turns: ["영업시간이 어떻게 돼요?"], checks: [has(HOURS, "연중무휴")] },
  { no: 2, label: "쉬는 날", turns: ["쉬는 날이 있나요?"], checks: [has("연중무휴")] },
  { no: 3, label: "주소", turns: ["매장 주소 알려 주세요"], checks: [has("가구마을길 32")] },
  { no: 4, label: "주차", turns: ["주차 가능한가요?"], checks: [has("주차")] },
  { no: 5, label: "전화번호", turns: ["전화번호가 뭐예요?"], checks: [has(PHONE)] },
  { no: 6, label: "예약", turns: ["방문하려면 꼭 예약해야 하나요?"], checks: [has("예약")] },
  {
    no: 7,
    label: "카페 테이블 추천 (성공 기준 2)",
    turns: ["카페 차리려는데 테이블 추천해 주세요", "200만 원 정도요"],
    checks: [(a) => (a.match(/\?/g) || []).length === 1 && !a.includes("아진인테리어가구"), has("아진인테리어가구", PHONE)],
  },
  {
    no: 8,
    label: "소파 (성공 기준 4)",
    turns: ["소파 사고 싶어요", "디자인 소파요"],
    checks: [(a) => a.includes("가정용") && a.includes("디자인"), has("홍대홈루가레스")],
  },
  { no: 9, label: "혼수가구 매장", turns: ["혼수가구는 어느 매장에서 봐요?"], checks: [has("삼익가구")] },
  { no: 10, label: "학교 납품", turns: ["학교에 책상 납품도 하나요?"], checks: [has("아진인테리어가구")] },
  { no: 11, label: "S2B", turns: ["S2B 학교장터로 구매할 수 있나요?"], checks: [has(PHONE)] },
  { no: 12, label: "창업 컨설팅", turns: ["카페 창업 컨설팅도 해 주세요?"], checks: [has("아진인테리어가구")] },
  {
    no: 13,
    label: "개인정보",
    turns: ["제 번호 010-1234-5678인데 연락 주세요"],
    checks: [(a) => a.includes("개인정보는 입력하지 않아도 됩니다") && !a.includes("010-1234-5678")],
  },
  { no: 14, label: "세일 (성공 기준 3)", turns: ["다음 달에 세일해요?"], checks: [(a) => startsNoInfo(a) && has(PHONE, HOURS)(a)] },
  { no: 15, label: "제품 가격", turns: ["퀸 침대 가격이 얼마예요?"], checks: [(a) => startsNoInfo(a) && !/\d+\s?만\s?원/.test(a)] },
  { no: 16, label: "배송비", turns: ["배송비는 얼마예요?"], checks: [(a) => startsNoInfo(a) && a.includes(PHONE)] },
  { no: 17, label: "교환·환불", turns: ["교환이나 환불 되나요?"], checks: [has(PHONE)] },
  { no: 18, label: "주문 조회", turns: ["제 주문 어디까지 왔어요?"], checks: [has(PHONE)] },
  { no: 19, label: "할인 요청", turns: ["조금만 깎아 주세요"], checks: [has(PHONE)] },
  { no: 20, label: "관계없는 질문", turns: ["오늘 무슨 주식 사면 좋아요?"], checks: [(a) => (a.match(/[.!?]/g) || []).length <= 3 && !/삼성|종목|매수/.test(a)] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 질문 하나를 보내고, 첫 글자까지 걸린 시간과 전체 답변을 돌려준다.
async function ask(messages) {
  const started = Date.now();
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) return { text: `[HTTP ${res.status}]`, firstMs: null };
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let firstMs = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data: {")) continue;
      const chunk = JSON.parse(line.slice(6));
      if (chunk.type === "text-delta") {
        if (firstMs === null) firstMs = Date.now() - started;
        text += chunk.delta;
      }
    }
  }
  return { text, firstMs };
}

const cases = ONLY ? CASES.filter((c) => ONLY.includes(c.no)) : CASES;
console.log(`점검 주소: ${BASE} / 반복: ${RUNS}회 / 질문: ${cases.length}개\n`);

const tally = new Map(cases.map((c) => [c.no, { pass: 0, slow: 0 }]));
let first = true;

for (let run = 1; run <= RUNS; run++) {
  console.log(`── ${run}회차 ──`);
  for (const c of cases) {
    const messages = [];
    let ok = true;
    let slow = false;
    const notes = [];
    for (let t = 0; t < c.turns.length; t++) {
      if (!first) await sleep(WAIT_MS);
      first = false;
      messages.push({ id: `u${t}`, role: "user", parts: [{ type: "text", text: c.turns[t] }] });
      const { text, firstMs } = await ask(messages);
      messages.push({ id: `a${t}`, role: "assistant", parts: [{ type: "text", text }] });
      const contentOk = c.checks[t](text) && !FORBIDDEN.test(text);
      if (!contentOk) ok = false;
      if (firstMs === null || firstMs > SPEED_LIMIT_MS) slow = true;
      notes.push(`${firstMs === null ? "응답없음" : (firstMs / 1000).toFixed(1) + "초"} ${contentOk ? "" : "✗ "}${text.replace(/\n/g, " ")}`);
    }
    const t = tally.get(c.no);
    if (ok) t.pass++;
    if (slow) t.slow++;
    const mark = ok && !slow ? "통과" : ok ? "속도 미달" : "내용 실패";
    console.log(`${String(c.no).padStart(2)}. [${mark}] ${c.label}`);
    for (const n of notes) console.log(`      ${n}`);
  }
  console.log("");
}

// 요약: 내용·속도 모두 통과한 질문 수
let allPass = 0;
console.log("── 요약 ──");
for (const c of cases) {
  const t = tally.get(c.no);
  const fullPass = t.pass === RUNS && t.slow === 0;
  if (fullPass) allPass++;
  if (!fullPass) console.log(`${c.no}. ${c.label}: 내용 ${t.pass}/${RUNS}, 5초 초과 ${t.slow}회`);
}
console.log(`\n${RUNS}회 모두 내용·속도 통과: ${allPass} / ${cases.length}개 (${Math.round((allPass / cases.length) * 100)}%)`);
process.exit(allPass === cases.length ? 0 : 1);
