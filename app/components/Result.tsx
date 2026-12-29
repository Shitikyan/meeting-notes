import type { Meeting } from "@/lib/meeting";
import { CopyButton } from "./CopyButton";

type Props = {
  meeting: Meeting;
  /** Связь задач с текстом встречи. На отдельной странице текста нет, там показываем саму цитату. */
  source?: {
    /** Номер задачи, источник которой сейчас выделен в тексте. */
    active: number | null;
    /** Места в тексте, откуда взяты задачи. */
    ranges: ([number, number] | null)[];
    onToggle: (index: number) => void;
  };
};

export function Result({ meeting, source }: Props) {
  const { summary, tasks } = meeting;
  return (
    <>
      <section>
        <div className="section-head">
          <h2>Резюме</h2>
          <CopyButton text={toPlainText(meeting)}>Скопировать итоги</CopyButton>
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
              <li key={index} className="task" data-active={source?.active === index ? "" : undefined}>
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
                {source?.ranges[index] && (
                  <button
                    type="button"
                    className="link source"
                    aria-pressed={source.active === index}
                    onClick={() => source.onToggle(index)}
                  >
                    {source.active === index ? "Убрать выделение" : "Показать в тексте"}
                  </button>
                )}
                {!source && task.quote && <p className="quote">Из разговора: «{task.quote}»</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function toPlainText({ title, summary, tasks }: Meeting): string {
  const lines = tasks.map((task) => {
    const what = task.owner ? `${task.owner} — ${task.title[0].toLowerCase()}${task.title.slice(1)}` : task.title;
    return `• ${what}${task.deadline ? ` (срок: ${task.deadline})` : ""}`;
  });
  return [title, "", summary, "", "Задачи", ...(lines.length ? lines : ["Задачи не обсуждали."])].join("\n");
}
