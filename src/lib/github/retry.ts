/**
 * Logique pure de backoff (testable sans réseau).
 */

export type HeaderBag = Record<string, string | number | undefined>;

export const MAX_ATTEMPTS = 4; // 1 essai + 3 nouvelles tentatives
export const MAX_WAIT_MS = 60_000; // au-delà, on abandonne plutôt que de bloquer la page

function header(headers: HeaderBag | undefined, name: string): string | undefined {
  const v = headers?.[name];
  return v === undefined ? undefined : String(v);
}

/** Un 403 est-il un rate limit (primaire ou secondaire) plutôt qu'un refus d'accès ? */
export function isRateLimit(status: number, headers: HeaderBag | undefined, message: string): boolean {
  if (status === 429) return true;
  if (status !== 403) return false;
  if (header(headers, "retry-after") !== undefined) return true;
  if (header(headers, "x-ratelimit-remaining") === "0") return true;
  return /rate limit/i.test(message);
}

/**
 * Délai avant la prochaine tentative, en ms.
 * Priorité : `retry-after` (s) → `x-ratelimit-reset` (epoch s) → exponentiel 1s, 2s, 4s…
 */
export function retryDelayMs(attempt: number, headers: HeaderBag | undefined, now: number = Date.now()): number {
  const retryAfter = header(headers, "retry-after");
  if (retryAfter !== undefined) {
    const s = Number(retryAfter);
    if (Number.isFinite(s) && s >= 0) return Math.ceil(s * 1000);
  }
  const remaining = header(headers, "x-ratelimit-remaining");
  const reset = header(headers, "x-ratelimit-reset");
  if (remaining === "0" && reset !== undefined) {
    const resetMs = Number(reset) * 1000;
    if (Number.isFinite(resetMs)) return Math.max(0, resetMs - now) + 1000;
  }
  return 1000 * 2 ** Math.max(0, attempt - 1);
}

export function shouldRetryStatus(status: number): boolean {
  return status === 429 || status === 403 || status === 502 || status === 503 || status === 504;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
