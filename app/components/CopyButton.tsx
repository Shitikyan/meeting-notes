"use client";

import { useState } from "react";

export function CopyButton({ text, children }: { text: string; children: string }) {
  const [status, setStatus] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Скопировано");
    } catch {
      setStatus("Не удалось скопировать");
    }
    setTimeout(() => setStatus(null), 2000);
  }

  return (
    <button type="button" className="copy" onClick={copy} aria-live="polite">
      {status ?? children}
    </button>
  );
}
