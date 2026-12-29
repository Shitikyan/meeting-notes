import { checkTranscript, type ApiError, type Meeting } from "@/lib/meeting";
import { isRateLimited } from "@/lib/rate-limit";
import { summarize, SummarizeError } from "@/lib/summarize";

export const maxDuration = 200;

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const transcript: unknown = body?.transcript;
  if (typeof transcript !== "string") return fail("Неверный формат запроса.", 400);

  // Клиент проверяет то же самое, но запрос можно отправить и в обход страницы.
  const problem = checkTranscript(transcript);
  if (problem) return fail(problem, 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (isRateLimited(ip)) return fail("Слишком много запросов. Попробуйте через несколько минут.", 429);

  try {
    return Response.json((await summarize(transcript, request.signal)) satisfies Meeting);
  } catch (error) {
    if (error instanceof SummarizeError) return fail(error.message, error.status);
    console.error("Непредвиденная ошибка:", error);
    return fail("Что-то пошло не так. Попробуйте ещё раз.", 500);
  }
}

function fail(error: string, status: number): Response {
  return Response.json({ error } satisfies ApiError, { status });
}
