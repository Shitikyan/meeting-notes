"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseHistory, readHistory, removeFromHistory, watchHistory } from "@/lib/history";

const date = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Список прошлых встреч. current — ссылка на встречу, которая уже открыта. */
export function History({ current }: { current?: string }) {
  const saved = useSyncExternalStore(watchHistory, readHistory, () => null);
  const items = useMemo(() => parseHistory(saved), [saved]);
  if (items.length === 0) return null;

  return (
    <section className="history" aria-labelledby="history-title">
      <h2 id="history-title">Прошлые встречи</h2>
      <p>Список хранится только в этом браузере.</p>
      <ul>
        {items.map(({ link, title, taskCount, createdAt }) => (
          <li key={link}>
            <a href={link} aria-current={link === current ? "page" : undefined}>
              <span className="history-name">{title}</span>
              <span className="history-facts">
                {date.format(createdAt)} · {taskCount ? `Задач: ${taskCount}` : "Без задач"}
              </span>
            </a>
            <button type="button" aria-label={`Убрать из списка: ${title}`} onClick={() => removeFromHistory(link)}>
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
