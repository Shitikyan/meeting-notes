/**
 * Простой лимит запросов с одного адреса, чтобы публичную демоверсию не израсходовали за минуту.
 * Счётчик живёт в памяти одного экземпляра сервера: для демо достаточно, для продакшена нужен Redis.
 */
const WINDOW_MS = 10 * 60_000;
const MAX_REQUESTS = 30;

const requests = new Map<string, number[]>();

export function isRateLimited(ip: string, now = Date.now()): boolean {
  for (const [key, times] of requests) {
    if (now - times[times.length - 1] >= WINDOW_MS) requests.delete(key);
  }
  const recent = (requests.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  requests.set(ip, [...recent, now]);
  return false;
}
