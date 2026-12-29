import { meetingSchema, type Meeting } from "./meeting";

/**
 * Итоги целиком помещаются в ссылку: сжимаем JSON и кладём его после «#».
 * Эту часть адреса браузер не отправляет на сервер, поэтому хранить итоги у себя не нужно.
 */
export async function toLink(meeting: Meeting): Promise<string> {
  const packed = await convert(new TextEncoder().encode(JSON.stringify(meeting)), new CompressionStream("deflate-raw"));
  const base64 = btoa(Array.from(packed, (byte) => String.fromCharCode(byte)).join(""));
  return `/meeting#${base64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;
}

/** Читает итоги из части адреса после «#». Возвращает null, если ссылка повреждена. */
export async function fromHash(hash: string): Promise<Meeting | null> {
  try {
    const base64 = hash.replace(/^#/, "").replaceAll("-", "+").replaceAll("_", "/");
    const packed = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const json = await convert(packed, new DecompressionStream("deflate-raw"));
    return meetingSchema.parse(JSON.parse(new TextDecoder().decode(json)));
  } catch {
    return null;
  }
}

async function convert(bytes: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream) {
  const stream = new Blob([bytes]).stream().pipeThrough(through);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
