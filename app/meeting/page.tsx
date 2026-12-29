import type { Metadata } from "next";
import { SharedMeeting } from "../components/SharedMeeting";

export const metadata: Metadata = {
  title: "Итоги встречи",
  robots: { index: false },
};

export default function MeetingPage() {
  return (
    <main className="page">
      <SharedMeeting />
    </main>
  );
}
