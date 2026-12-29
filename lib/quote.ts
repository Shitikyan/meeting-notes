/**
 * Находит цитату в тексте и возвращает её границы [начало, конец).
 * Не учитывает регистр, переносы строк, «ё» и вид кавычек и тире:
 * модель может слегка изменить их при цитировании.
 */
export function findQuote(text: string, quote: string): [number, number] | null {
  const source = normalize(text);
  const needle = normalize(quote).chars.trim();
  if (!needle) return null;

  const at = source.chars.indexOf(needle);
  if (at === -1) return null;
  return [source.positions[at], source.positions[at + needle.length - 1] + 1];
}

/** Упрощает текст и запоминает, на каком месте исходника стоял каждый символ. */
function normalize(text: string) {
  let chars = "";
  const positions: number[] = [];

  for (let i = 0; i < text.length; i++) {
    let char = text[i].toLowerCase();
    if (/\s/.test(char)) char = " ";
    else if (char === "ё") char = "е";
    else if (/[«»“”„]/.test(char)) char = '"';
    else if (/[–—]/.test(char)) char = "-";

    if (char === " " && chars.endsWith(" ")) continue;
    // toLowerCase может вернуть больше одного символа, поэтому берём каждый.
    for (const unit of char.split("")) {
      chars += unit;
      positions.push(i);
    }
  }
  return { chars, positions };
}
