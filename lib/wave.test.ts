import { expect, test } from "vitest";
import { overlaps, toWave } from "./wave";

test("столбик на слово: самое длинное — высокое, самое короткое — низкое", () => {
  const text = "Аня:\n\nя подготовлю макет";
  const wave = toWave(text);
  expect(wave.map(({ start, end }) => text.slice(start, end))).toEqual(["Аня:", "я", "подготовлю", "макет"]);
  expect(wave[1].height).toBe(0);
  expect(wave[2].height).toBe(1);
});

test("длинный разговор помещается в заданное число столбиков и не теряет конец", () => {
  const text = "Обсудили план. ".repeat(1000).trim();
  const wave = toWave(text, 72);
  expect(wave.length).toBeLessThanOrEqual(72);
  expect(wave.at(-1)?.end).toBe(text.length);
});

test("пустой текст — пустая волна", () => {
  expect(toWave(" \n ")).toEqual([]);
});

test("находит столбики, в которые попала цитата", () => {
  const wave = toWave("Привет. Аня подготовит макет. Пока.");
  expect(wave.map((bar) => overlaps(bar, [8, 28]))).toEqual([false, true, true, true, false]);
});
