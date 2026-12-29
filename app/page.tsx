import { History } from "./components/History";
import { Workspace } from "./components/Workspace";

export default function Page() {
  return (
    <main className="page">
      <header className="intro">
        <h1>Из разговора — в список задач</h1>
        <p>Вставьте расшифровку встречи и получите краткое резюме и задачи. Имена и сроки — только те, что прозвучали.</p>
      </header>
      <Workspace />
      <History />
    </main>
  );
}
