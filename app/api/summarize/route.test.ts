import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { MAX_CHARS } from "@/lib/meeting";
import { POST } from "./route";

/** Вместо модели отвечает локальный сервер, поэтому настоящий SDK проверяется без ключа и расходов. */
let server: Server;
let reply: { status: number; body: unknown };
let sent: { input: string; store: boolean }[] = [];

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
  vi.stubEnv("AI_GATEWAY_URL", `http://127.0.0.1:${port}`);
  vi.stubEnv("AI_GATEWAY_API_KEY", "test");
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

const respond = (content: unknown, status = "completed") => ({
  status: 200,
  body: {
    id: "resp_1",
    object: "response",
    status,
    incomplete_details: status === "incomplete" ? { reason: "max_output_tokens" } : null,
    output: [{ id: "msg_1", type: "message", role: "assistant", status, content: [content] }],
  },
});
const answer = (output: unknown, status?: string) =>
  respond({ type: "output_text", text: JSON.stringify(output), annotations: [] }, status);
const failure = (status: number, code: string) => ({ status, body: { error: { message: "secret", type: code, code } } });

const transcript = "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

test("возвращает резюме и задачи, а выдуманную цитату убирает", async () => {
  reply = answer({
    title: "Первая версия",
    summary: "Первая версия выйдет в пятницу.",
    tasks: [
      { title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Аня подготовит макет" },
      { title: "Проверить форму", owner: " ", deadline: null, quote: "этого в тексте нет" },
    ],
  });
  const response = await post({ transcript });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    title: "Первая версия",
    summary: "Первая версия выйдет в пятницу.",
    tasks: [
      { title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Аня подготовит макет" },
      { title: "Проверить форму", owner: null, deadline: null, quote: "" },
    ],
  });
  expect(sent[0].input).toContain(transcript);
  expect(sent[0].store).toBe(false);
});

test("не обращается к модели, если текст пустой, слишком длинный или запрос испорчен", async () => {
  for (const body of [{ transcript: " \n\t " }, { transcript: "а".repeat(MAX_CHARS + 1) }, {}, "не json"]) {
    expect((await post(body)).status).toBe(400);
  }
  expect(sent).toHaveLength(0);
});

test("из склеенной цитаты берёт самую длинную настоящую фразу", async () => {
  reply = answer({
    title: "Макет",
    summary: "Аня готовит макет.",
    tasks: [{ title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Марина: Хорошо… Аня подготовит макет" }],
  });
  const { tasks } = await (await post({ transcript })).json();
  expect(tasks[0].quote).toBe("Аня подготовит макет");
});

test("объясняет, если в тексте нет встречи", async () => {
  reply = answer({ title: "", summary: "", tasks: [] });
  const response = await post({ transcript: "asdf qwer" });
  expect(response.status).toBe(422);
  expect((await response.json()).error).toContain("не нашлось разговора");
});

test.each([
  ["ошибка сервера модели", failure(500, "server_error"), 502],
  ["неверный ключ", failure(401, "invalid_api_key"), 502],
  ["закончились деньги на счёте", failure(429, "insufficient_quota"), 502],
  ["слишком много запросов", failure(429, "rate_limit_exceeded"), 503],
  ["перегрузка", failure(503, "overloaded"), 503],
  ["отказ модели", respond({ type: "refusal", refusal: "secret" }), 422],
  ["оборванный ответ", answer({}, "incomplete"), 502],
  ["ответ не по схеме", answer({ summary: 1 }), 502],
])("понятное сообщение и без внутренних деталей: %s", async (_name, modelReply, status) => {
  reply = modelReply;
  const response = await post({ transcript });
  expect(response.status).toBe(status);
  const { error } = await response.json();
  expect(error).toMatch(/[а-я]/i);
  expect(error).not.toContain("secret");
});

test("ограничивает число запросов с одного адреса", async () => {
  reply = answer({ title: "", summary: "Обсудили планы.", tasks: [] });
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await post({ transcript }, "10.9.9.9")).status);
  expect(statuses.slice(0, 30).every((status) => status === 200)).toBe(true);
  expect(statuses[30]).toBe(429);
});
