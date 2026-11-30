import "server-only";

import type { GqlRateLimit, RateLimitInfo } from "./types";

const store = globalThis as typeof globalThis & { __ghRateLimit?: RateLimitInfo };

export function recordRateLimit(rl: GqlRateLimit | null | undefined): void {
  if (!rl) return;
  store.__ghRateLimit = {
    limit: rl.limit,
    remaining: rl.remaining,
    resetAt: rl.resetAt,
    observedAt: new Date().toISOString(),
  };
}

/** Dernier quota GraphQL connu (null tant qu'aucune requête n'a abouti). */
export function getRateLimit(): RateLimitInfo | null {
  return store.__ghRateLimit ?? null;
}
