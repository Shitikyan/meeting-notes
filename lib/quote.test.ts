import { expect, test } from "vitest";
import { findQuote } from "./quote";

const cut = (text: string, quote: string) => {
  const range = findQuote(text, quote);
  return range && text.slice(...range);
};

test("находит точную цитату", () => {
  expect(cut("Договорились. Аня подготовит макет, ок?", "Аня подготовит макет")).toBe("Аня подготовит макет");
});

test("не зависит от регистра, переносов, «ё», кавычек и тире", () => {
  expect(cut("Итак:\n\nПётр  проверит\n«форму» — завтра.", 'петр проверит "форму" - завтра')).toBe(
    "Пётр  проверит\n«форму» — завтра",
  );
});

test("возвращает null, если цитаты нет или она пустая", () => {
  expect(findQuote("Аня подготовит макет", "Борис проверит форму")).toBeNull();
  expect(findQuote("Аня подготовит макет", "  ")).toBeNull();
});
