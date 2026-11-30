/** Règles métier et agrégats (fonctions pures, utilisables côté client et serveur). */

import type { LanguageShare, RepoSummary } from "@/lib/github/types";

const DAY_MS = 24 * 60 * 60 * 1000;
export const ACTIVE_DAYS = 30;
export const DORMANT_MONTHS = 6;

function parseDate(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/** Push il y a moins de 30 jours. Un dépôt jamais poussé n'est pas actif. */
export function isActive(pushedAt: string | null, now: number = Date.now()): boolean {
  const t = parseDate(pushedAt);
  return t !== null && now - t < ACTIVE_DAYS * DAY_MS;
}

/** Aucun push depuis plus de 6 mois — ou jamais poussé (pushedAt null). */
export function isDormant(pushedAt: string | null, now: number = Date.now()): boolean {
  const t = parseDate(pushedAt);
  if (t === null) return true;
  const threshold = new Date(now);
  threshold.setMonth(threshold.getMonth() - DORMANT_MONTHS);
  return t < threshold.getTime();
}

export interface Kpis {
  total: number;
  public: number;
  private: number;
  internal: number;
  stars: number;
  openIssues: number;
  openPullRequests: number;
  active: number;
  dormant: number;
}

export function computeKpis(repos: readonly RepoSummary[], now: number = Date.now()): Kpis {
  const k: Kpis = {
    total: repos.length,
    public: 0,
    private: 0,
    internal: 0,
    stars: 0,
    openIssues: 0,
    openPullRequests: 0,
    active: 0,
    dormant: 0,
  };
  for (const r of repos) {
    k[r.visibility] += 1;
    k.stars += r.stars;
    k.openIssues += r.openIssues;
    k.openPullRequests += r.openPullRequests;
    if (isActive(r.pushedAt, now)) k.active += 1;
    if (isDormant(r.pushedAt, now)) k.dormant += 1;
  }
  return k;
}

export const OTHER_LANGUAGES = "Autres";

/**
 * Répartition des langages pondérée par le nombre d'octets.
 * Les forks sont exclus par défaut (ce n'est pas « mon » code).
 */
export function aggregateLanguages(
  repos: readonly RepoSummary[],
  { includeForks = false, top = 8 }: { includeForks?: boolean; top?: number } = {},
): LanguageShare[] {
  const totals = new Map<string, LanguageShare>();
  for (const r of repos) {
    if (r.isFork && !includeForks) continue;
    for (const l of r.languages) {
      const cur = totals.get(l.name);
      if (cur) cur.bytes += l.bytes;
      else totals.set(l.name, { name: l.name, color: l.color, bytes: l.bytes });
    }
  }
  const sorted = [...totals.values()].sort((a, b) => b.bytes - a.bytes);
  if (sorted.length <= top) return sorted;
  const head = sorted.slice(0, top);
  const rest = sorted.slice(top).reduce((sum, l) => sum + l.bytes, 0);
  return [...head, { name: OTHER_LANGUAGES, color: null, bytes: rest }];
}
