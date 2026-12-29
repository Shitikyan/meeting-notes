import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { MAX_CHARS } from "@/lib/meeting";
import { POST } from "./route";

/** Вместо Claude отвечает локальный сервер, поэтому настоящий SDK проверяется без ключа и расходов. */
let server: Server;
let reply: { status: number; body: unknown };
let sent: { model: string; messages: { content: string }[] }[] = [];

beforeAll(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      sent.push(JSON.parse(raw));
      res.writeHead(reply.status, { "content-type": "application/json", "x-should-retry": "false" });
      res.end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${port}`);
  vi.stubEnv("ANTHROPIC_API_KEY", "test");
});
afterAll(() => void server.close());
beforeEach(() => void (sent = []));

let visitor = 0;
const post = (body: unknown, ip = `10.0.0.${visitor++}`) =>
  POST(
    new Request("http://localhost/api/summarize", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

const answer = (output: unknown, stop_reason = "end_turn") => ({
  status: 200,
  body: {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: [{ type: "text", text: JSON.stringify(output) }],
    stop_reason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});

const transcript = "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

test("возвращает резюме и задачи, а выдуманную цитату убирает", async () => {
  reply = answer({
    isMeeting: true,
    summary: "Первая версия выйдет в пятницу.",
    tasks: [
      { title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Аня подготовит макет" },
      { title: "Проверить форму", owner: " ", deadline: null, quote: "этого в тексте нет" },
    ],
  });
  const response = await post({ transcript });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    summary: "Первая версия выйдет в пятницу.",
    tasks: [
      { title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Аня подготовит макет" },
      { title: "Проверить форму", owner: null, deadline: null, quote: "" },
    ],
  });
  expect(sent[0].messages[0].content).toContain(transcript);
});

test("не обращается к модели, если текст пустой, слишком длинный или запрос испорчен", async () => {
  for (const body of [{ transcript: " \n\t " }, { transcript: "а".repeat(MAX_CHARS + 1) }, {}, "не json"]) {
    expect((await post(body)).status).toBe(400);
  }
  expect(sent).toHaveLength(0);
});

test("объясняет, если в тексте нет встречи", async () => {
  reply = answer({ isMeeting: false, summary: "", tasks: [] });
  const response = await post({ transcript: "asdf qwer" });
  expect(response.status).toBe(422);
  expect((await response.json()).error).toContain("не нашлось разговора");
});

test.each([
  ["ошибка сервера модели", { status: 500, body: { type: "error", error: { type: "api_error", message: "secret" } } }, 502],
  ["неверный ключ", { status: 401, body: { type: "error", error: { type: "authentication_error", message: "secret" } } }, 502],
  ["перегрузка", { status: 529, body: { type: "error", error: { type: "overloaded_error", message: "secret" } } }, 503],
  ["отказ модели", answer({}, "refusal"), 422],
  ["оборванный ответ", answer({}, "max_tokens"), 502],
  ["ответ не по схеме", answer({}, "schema_enforcement_failed"), 502],
])("понятное сообщение и без внутренних деталей: %s", async (_name, modelReply, status) => {
  reply = modelReply;
  const response = await post({ transcript });
  expect(response.status).toBe(status);
  const { error } = await response.json();
  expect(error).toMatch(/[а-я]/i);
  expect(error).not.toContain("secret");
});

test("ограничивает число запросов с одного адреса", async () => {
  reply = answer({ isMeeting: true, summary: "Обсудили планы.", tasks: [] });
  const statuses = [];
  for (let i = 0; i < 16; i++) statuses.push((await post({ transcript }, "10.9.9.9")).status);
  expect(statuses.slice(0, 15).every((status) => status === 200)).toBe(true);
  expect(statuses[15]).toBe(429);
});
