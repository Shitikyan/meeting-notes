import { expect, test } from "vitest";
import { parseHistory, withItem, type HistoryItem } from "./history";

const item = (id: number): HistoryItem => ({
  link: `/meeting#${id}`,
  title: `Встреча ${id}`,
  taskCount: 2,
  createdAt: id,
});

test("новая встреча первая, повторная не дублируется", () => {
  const items = withItem(withItem([], item(1)), item(2));
  expect(items.map(({ title }) => title)).toEqual(["Встреча 2", "Встреча 1"]);
  expect(withItem(items, item(1)).map(({ title }) => title)).toEqual(["Встреча 1", "Встреча 2"]);
});

test("хранит не больше 50 встреч", () => {
  const full = Array.from({ length: 50 }, (_, i) => item(i));
  const items = withItem(full, item(100));
  expect(items).toHaveLength(50);
  expect(items[0]).toEqual(item(100));
});

test("повреждённые данные и чужие ссылки — пустой список, а не сбой", () => {
  expect(parseHistory(JSON.stringify([item(1)]))).toEqual([item(1)]);
  for (const bad of [null, "", "{", "{}", JSON.stringify([{ ...item(1), link: "javascript:alert(1)" }])]) {
    expect(parseHistory(bad)).toEqual([]);
  }
});
