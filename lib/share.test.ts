import { expect, test } from "vitest";
import type { Meeting } from "./meeting";
import { fromHash, toLink } from "./share";

const task = { title: "Подготовить макет", owner: "Аня", deadline: null, quote: "Аня подготовит макет" };
const meeting: Meeting = { title: "Запуск кабинета", summary: "Релиз в пятницу. 🚀", tasks: [task] };

const hashOf = (link: string) => link.slice(link.indexOf("#"));

test("итоги из ссылки совпадают с исходными", async () => {
  const link = await toLink(meeting);
  expect(link).toMatch(/^\/meeting#[\w-]+$/);
  expect(await fromHash(hashOf(link))).toEqual(meeting);
});

test("большие итоги тоже помещаются в ссылку", async () => {
  const big = { ...meeting, tasks: Array.from({ length: 60 }, (_, i) => ({ ...task, title: `Задача ${i}` })) };
  expect(await fromHash(hashOf(await toLink(big)))).toEqual(big);
});

test("повреждённая или чужая ссылка — null, а не сбой", async () => {
  const hash = hashOf(await toLink(meeting));
  const foreign = hashOf(await toLink({ hello: 1 } as unknown as Meeting));
  for (const bad of ["", "#", "#привет", "#abc", hash.slice(0, -10), foreign]) {
    expect(await fromHash(bad)).toBeNull();
  }
});
