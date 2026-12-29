import { z } from "zod";

/** Прошлые встречи хранятся в браузере пользователя. Сами итоги лежат в ссылке, см. share.ts. */

const KEY = "meetings";
const CHANGED = "meetings-changed";
const MAX_ITEMS = 50;

const historySchema = z.array(
  z.object({
    link: z.string().startsWith("/meeting#"),
    title: z.string(),
    taskCount: z.number(),
    /** Когда составили итоги, в миллисекундах. */
    createdAt: z.number(),
  }),
);

export type HistoryItem = z.infer<typeof historySchema>[number];

/** Разбирает сохранённый список. Если данные повреждены, начинает с пустого. */
export function parseHistory(saved: string | null): HistoryItem[] {
  try {
    return historySchema.parse(JSON.parse(saved ?? "[]"));
  } catch {
    return [];
  }
}

/** Новая встреча становится первой, самые старые сверх лимита убираем. */
export function withItem(items: HistoryItem[], item: HistoryItem): HistoryItem[] {
  return [item, ...items.filter(({ link }) => link !== item.link)].slice(0, MAX_ITEMS);
}

export function addToHistory(item: HistoryItem) {
  write(withItem(parseHistory(readHistory()), item));
}

export function removeFromHistory(link: string) {
  write(parseHistory(readHistory()).filter((item) => item.link !== link));
}

/** Возвращает строку, а не список: так React видит, изменились ли данные. */
export function readHistory(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Сообщает об изменениях в этой и в соседних вкладках. */
export function watchHistory(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function write(items: HistoryItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Браузер запретил хранение или место закончилось. Итоги всё равно показаны на экране.
  }
  window.dispatchEvent(new Event(CHANGED));
}
