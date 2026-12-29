"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Meeting } from "@/lib/meeting";
import { fromHash } from "@/lib/share";
import { CopyButton } from "./CopyButton";
import { History } from "./History";
import { Result } from "./Result";

type Shared = { url: string; meeting: Meeting | null };

/** Страница готовых итогов. Всё, что нужно показать, лежит в самой ссылке. */
export function SharedMeeting() {
  const [shared, setShared] = useState<Shared | null>(null);

  useEffect(() => {
    async function read() {
      const url = location.href;
      const meeting = await fromHash(location.hash);
      setShared({ url, meeting });
      if (meeting) document.title = meeting.title;
    }
    void read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (!shared) return null;
  const { url, meeting } = shared;

  return (
    <>
      <header className="intro">
        <h1>{meeting ? meeting.title : "Ссылка не открылась"}</h1>
        <nav className="shared-actions">
          {meeting && <CopyButton text={url}>Скопировать ссылку</CopyButton>}
          <Link href="/" className="link">
            Составить итоги другой встречи
          </Link>
        </nav>
      </header>
      <div className="stage">
        <div className="card output">
          {meeting ? (
            <Result meeting={meeting} />
          ) : (
            <p>Похоже, ссылка скопирована не полностью. Попросите отправить её ещё раз.</p>
          )}
        </div>
      </div>
      <History current={`${location.pathname}${new URL(url).hash}`} />
    </>
  );
}
