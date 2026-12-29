import { z } from "zod";

/** Общие правила для клиента и сервера: что можно отправить и что приходит в ответ. */

export const MAX_CHARS = 100_000;

export const taskSchema = z.object({
  title: z.string().describe("Что нужно сделать: коротко, начиная с глагола в неопределённой форме"),
  owner: z.string().nullable().describe("Имя ответственного в именительном падеже. null, если его не назвали"),
  deadline: z
    .string()
    .nullable()
    .describe("Срок именно этой задачи, словами из разговора. null, если его не назвали"),
  quote: z.string().describe("Дословный фрагмент расшифровки, из которого взята задача"),
});

export const meetingSchema = z.object({
  isMeeting: z.boolean().describe("false, если в тексте нет содержания встречи: случайные символы, пустая болтовня"),
  summary: z.string().describe("Краткое резюме встречи, 1–4 предложения. Пустая строка, если isMeeting = false"),
  tasks: z.array(taskSchema),
});

export type Task = z.infer<typeof taskSchema>;
export type Meeting = { summary: string; tasks: Task[] };
export type ApiError = { error: string };

/** Возвращает сообщение для пользователя, если текст отправлять нельзя, иначе null. */
export function checkTranscript(text: string): string | null {
  if (!text.trim()) return "Вставьте текст встречи, чтобы получить резюме и задачи.";
  if (text.length > MAX_CHARS) {
    return `Текст слишком длинный. Символов: ${text.length.toLocaleString("ru-RU")}, максимум: ${MAX_CHARS.toLocaleString("ru-RU")}. Разделите встречу на части.`;
  }
  return null;
}
