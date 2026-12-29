import { Workspace } from "./components/Workspace";

export default function Page() {
  return (
    <main className="page">
      <header className="intro">
        <h1>Итоги встречи</h1>
        <p>Вставьте расшифровку разговора. Вы получите краткое резюме и задачи: кто, что и к какому сроку.</p>
      </header>
      <Workspace />
    </main>
  );
}
