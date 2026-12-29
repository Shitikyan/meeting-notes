export type Bar = { start: number; end: number; height: number };

/**
 * Превращает текст в «звуковую волну»: столбик — это слово, высота зависит от длины слова.
 * В длинном тексте соседние слова объединяются, чтобы столбиков было не больше maxBars.
 */
export function toWave(text: string, maxBars = 72): Bar[] {
  const words = [...text.matchAll(/\S+/g)];
  const perBar = Math.ceil(words.length / maxBars) || 1;

  const bars: Bar[] = [];
  for (let i = 0; i < words.length; i += perBar) {
    const group = words.slice(i, i + perBar);
    const last = group[group.length - 1];
    const letters = group.reduce((sum, word) => sum + word[0].length, 0);
    bars.push({ start: group[0].index, end: last.index + last[0].length, height: letters / group.length });
  }

  // Растягиваем разницу между короткими и длинными словами на всю высоту волны.
  const heights = bars.map((bar) => bar.height);
  const min = Math.min(...heights);
  const range = Math.max(...heights) - min || 1;
  return bars.map((bar) => ({ ...bar, height: (bar.height - min) / range }));
}

export function overlaps(bar: Bar, range: [number, number]): boolean {
  return bar.start < range[1] && range[0] < bar.end;
}
