"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkTranscript, type ApiError, type Meeting, type Task } from "@/lib/meeting";
import { addToHistory } from "@/lib/history";
import { findQuote } from "@/lib/quote";
import { toLink } from "@/lib/share";
import { EXAMPLES } from "./examples";
import { Result } from "./Result";
import { TranscriptField } from "./TranscriptField";
import { Wave } from "./Wave";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; meeting: Meeting; link: string; source: string };

const NO_TASKS: Task[] = [];
const CLIENT_TIMEOUT_MS = 200_000;

export function Workspace() {
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const [active, setActive] = useState<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const output = useRef<HTMLDivElement>(null);

  const loading = state.status === "loading";
  const tasks = state.status === "done" ? state.meeting.tasks : NO_TASKS;
  /** Где в тексте находится источник каждой задачи. null, если фразу изменили или удалили. */
  const sources = useMemo(() => tasks.map((task) => findQuote(text, task.quote)), [tasks, text]);
  const highlight = active === null ? null : sources[active];

  // На телефоне результат ниже поля: показываем его, как только началась обработка.
  useEffect(() => {
    if (loading) output.current?.scrollIntoView({ block: "nearest" });
  }, [loading]);

  function edit(value: string) {
    setText(value);
    setInputError(null);
  }

  function showExample(value: string) {
    edit(value);
    setActive(null);
    setState({ status: "idle" });
  }

  async function submit() {
    if (loading) return;
    const problem = checkTranscript(text);
    setInputError(problem);
    if (problem) return;

    const controller = new AbortController();
    request.current = controller;
    setActive(null);
    setState({ status: "loading" });
    try {
      const meeting = await requestSummary(text, controller.signal);
      const link = await toLink(meeting);
      setState({ status: "done", meeting, link, source: text });
      addToHistory({ link, title: meeting.title, taskCount: meeting.tasks.length, createdAt: Date.now() });
    } catch (error) {
      if (controller.signal.aborted) setState({ status: "idle" });
      else setState({ status: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }

  return (
    <div className="stage" data-open={state.status === "idle" ? undefined : ""}>
      <form
        className="card talk"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="section-head">
          <label htmlFor="transcript">Текст встречи</label>
          <span className="hint">Символов: {text.length.toLocaleString("ru-RU")}</span>
        </div>
        <div className="examples" role="group" aria-label="Примеры текста">
          {EXAMPLES.map((example) => (
            <button
              key={example.name}
              type="button"
              aria-pressed={text === example.text}
              disabled={loading}
              onClick={() => showExample(example.text)}
            >
              {example.name}
            </button>
          ))}
        </div>
        <Wave text={text} sources={sources} active={highlight} playing={loading} />
        <TranscriptField
          value={text}
          onChange={edit}
          onSubmit={submit}
          error={inputError}
          highlight={highlight}
        />
        {inputError && (
          <p id="transcript-error" className="input-error" role="alert">
            {inputError}
          </p>
        )}
        <div className="actions">
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Составляем итоги…" : "Составить итоги"}
          </button>
          {loading && (
            <button type="button" className="link" onClick={() => request.current?.abort()}>
              Отменить
            </button>
          )}
        </div>
      </form>

      <div className="card output" ref={output} aria-live="polite" aria-busy={loading} hidden={state.status === "idle"}>
        {state.status === "loading" && <Loading />}
        {state.status === "error" && (
          <div className="failure" role="alert">
            <h2>Итоги не готовы</h2>
            <p>{state.message} Ваш текст сохранён.</p>
            <button type="button" className="secondary" onClick={submit}>
              Повторить
            </button>
          </div>
        )}
        {state.status === "done" && (
          <>
            {state.source !== text && (
              <p className="stale">Вы изменили текст. Чтобы обновить итоги, составьте их ещё раз.</p>
            )}
            <div className="meeting-name">
              <h2>{state.meeting.title}</h2>
              <a className="open" href={state.link} target="_blank" rel="noopener">
                Открыть страницу итогов ↗
              </a>
            </div>
            <Result
              meeting={state.meeting}
              source={{
                active,
                ranges: sources,
                onToggle: (index) => setActive(active === index ? null : index),
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="loading">
      <p>Читаем встречу и выписываем задачи…</p>
      <div className="lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

async function requestSummary(transcript: string, signal: AbortSignal): Promise<Meeting> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
      signal: AbortSignal.any([signal, timeout]),
    });
  } catch {
    throw new Error(
      timeout.aborted ? "Сервер не ответил вовремя." : "Нет связи с сервером. Проверьте интернет и повторите.",
    );
  }
  // Ошибка хостинга может прийти не в JSON, поэтому не полагаемся на формат ответа.
  const body = (await response.json().catch(() => null)) as Meeting | ApiError | null;
  if (body && "error" in body) throw new Error(body.error);
  if (!response.ok || !body) throw new Error("Сервер вернул ошибку. Попробуйте ещё раз.");
  return body;
}
