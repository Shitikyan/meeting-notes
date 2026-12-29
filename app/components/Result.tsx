"use client";

import { useState } from "react";
import type { Meeting } from "@/lib/meeting";

type Props = {
  meeting: Meeting;
  /** Номер задачи, источник которой сейчас выделен в тексте. */
  active: number | null;
  /** Места в тексте, откуда взяты задачи. */
  sources: ([number, number] | null)[];
  onToggleSource: (index: number) => void;
};

export function Result({ meeting, active, sources, onToggleSource }: Props) {
  const { summary, tasks } = meeting;
  return (
    <>
      <section>
        <div className="section-head">
          <h2>Резюме</h2>
          <CopyButton text={toPlainText(meeting)} />
        </div>
        <p className="summary">{summary}</p>
      </section>

      <section>
        <h2>
          Задачи {tasks.length > 0 && <span className="count">{tasks.length}</span>}
        </h2>
        {tasks.length === 0 ? (
          <p className="no-tasks">На этой встрече задачи не обсуждали.</p>
        ) : (
          <ol className="tasks">
            {tasks.map((task, index) => (
              <li key={index} className="task" data-active={active === index ? "" : undefined}>
                <p className="task-title">{task.title}</p>
                {(task.owner || task.deadline) && (
                  <dl className="task-facts">
                    {task.owner && (
                      <div>
                        <dt>Кто</dt>
                        <dd>{task.owner}</dd>
                      </div>
                    )}
                    {task.deadline && (
                      <div>
                        <dt>Срок</dt>
                        <dd>{task.deadline}</dd>
                      </div>
                    )}
                  </dl>
                )}
                {sources[index] && (
                  <button
                    type="button"
                    className="link source"
                    aria-pressed={active === index}
                    onClick={() => onToggleSource(index)}
                  >
                    {active === index ? "Убрать выделение" : "Показать в тексте"}
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Скопировать итоги");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Скопировано");
    } catch {
      setLabel("Не удалось скопировать");
    }
    setTimeout(() => setLabel("Скопировать итоги"), 2000);
  }
  return (
    <button type="button" className="copy" onClick={copy} aria-live="polite">
      {label}
    </button>
  );
}

function toPlainText({ summary, tasks }: Meeting): string {
  const lines = tasks.map(({ title, owner, deadline }) => {
    const task = owner ? `${owner} — ${title[0].toLowerCase()}${title.slice(1)}` : title;
    return `• ${task}${deadline ? ` (срок: ${deadline})` : ""}`;
  });
  return ["Резюме встречи", summary, "", "Задачи", ...(lines.length ? lines : ["Задачи не обсуждали."])].join("\n");
}
