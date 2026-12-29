import type { Metadata } from "next";
import { Golos_Text } from "next/font/google";
import "./globals.css";

const golos = Golos_Text({ subsets: ["cyrillic", "latin"], variable: "--font-golos" });

export const metadata: Metadata = {
  title: "Итоги встречи",
  description: "Вставьте расшифровку встречи и получите краткое резюме и список задач.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={golos.variable}>
      <body>{children}</body>
    </html>
  );
}
