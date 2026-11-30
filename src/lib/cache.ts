import "server-only";

/**
 * Cache mémoire très simple : TTL + déduplication des chargements concurrents.
 * Stocké sur globalThis pour survivre au rechargement à chaud (HMR) en dev.
 */

export const CACHE_TTL_MS = 5 * 60 * 1000;

interface Entry {
  value: unknown;
  expiresAt: number;
}

interface CacheState {
  entries: Map<string, Entry>;
  inflight: Map<string, Promise<unknown>>;
}

const g = globalThis as typeof globalThis & { __ghCache?: CacheState };
const state: CacheState = (g.__ghCache ??= { entries: new Map(), inflight: new Map() });

export async function cached<T>(key: string, load: () => Promise<T>, ttlMs: number = CACHE_TTL_MS): Promise<T> {
  const hit = state.entries.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const pending = state.inflight.get(key);
  if (pending) return pending as Promise<T>;

  const p = load()
    .then((value) => {
      state.entries.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      state.inflight.delete(key);
    });
  state.inflight.set(key, p);
  return p;
}

/** Vide tout le cache (bouton « Rafraîchir »). */
export function clearCache(): void {
  state.entries.clear();
}
