"use client";

import { useEffect, useRef } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  error: string | null;
  /** Границы фрагмента, который нужно выделить маркером. */
  highlight: [number, number] | null;
};

/**
 * Поле ввода с маркером. В textarea нельзя выделить часть текста цветом,
 * поэтому под ней лежит слой с тем же текстом, где фрагмент обёрнут в <mark>.
 */
export function TranscriptField({ value, onChange, onSubmit, error, highlight }: Props) {
  const field = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const [start, end] = highlight ?? [0, 0];

  useEffect(() => {
    if (start === end || !field.current || !mark.current) return;
    field.current.scrollTop = mark.current.offsetTop - field.current.clientHeight / 3;
    // На телефоне поле находится выше результата, поэтому возвращаем его на экран.
    field.current.scrollIntoView({ block: "nearest" });
  }, [start, end]);

  useEffect(() => {
    if (error) field.current?.focus();
  }, [error]);

  return (
    <div className="field" data-invalid={error ? "" : undefined}>
      <div className="field-layer" ref={layer} aria-hidden="true">
        {value.slice(0, start)}
        {end > start && <mark ref={mark}>{value.slice(start, end)}</mark>}
        {value.slice(end)}
        {"\n"}
      </div>
      <textarea
        id="transcript"
        ref={field}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (layer.current) layer.current.scrollTop = event.currentTarget.scrollTop;
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) onSubmit();
        }}
        placeholder={"Марина: Договорились выпустить первую версию в пятницу.\nАня: Я подготовлю макет…"}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "transcript-error" : undefined}
        spellCheck={false}
      />
    </div>
  );
}
