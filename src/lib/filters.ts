/** Filtres, tri et (dé)sérialisation dans l'URL — fonctions pures. */

import type { RepoSummary } from "@/lib/github/types";

export const SORT_KEYS = ["pushed", "stars", "name", "issues"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const VISIBILITY_FILTERS = ["all", "public", "private"] as const;
export type VisibilityFilter = (typeof VISIBILITY_FILTERS)[number];

export const VIEWS = ["table", "cards"] as const;
export type ViewMode = (typeof VIEWS)[number];

/** Valeur du filtre langage pour les dépôts sans langage détecté. */
export const NO_LANGUAGE = "__none";

export interface FilterState {
  q: string;
  vis: VisibilityFilter;
  lang: string; // "" = tous
  owner: string; // "" = tous
  forks: boolean;
  archived: boolean;
  /** Uniquement les dépôts qui publient un site. */
  site: boolean;
  sort: SortKey;
  view: ViewMode;
}

export const DEFAULT_FILTERS: FilterState = {
  q: "",
  vis: "all",
  lang: "",
  owner: "",
  forks: false,
  archived: false,
  site: false,
  sort: "pushed",
  view: "table",
};

interface ParamReader {
  get(name: string): string | null;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function parseFilters(params: ParamReader): FilterState {
  return {
    q: (params.get("q") ?? "").slice(0, 200),
    vis: oneOf(params.get("vis"), VISIBILITY_FILTERS, DEFAULT_FILTERS.vis),
    lang: params.get("lang") ?? "",
    owner: params.get("owner") ?? "",
    forks: params.get("forks") === "1",
    archived: params.get("archived") === "1",
    site: params.get("site") === "1",
    sort: oneOf(params.get("sort"), SORT_KEYS, DEFAULT_FILTERS.sort),
    view: oneOf(params.get("view"), VIEWS, DEFAULT_FILTERS.view),
  };
}

/** Query string sans les valeurs par défaut (URL courte et stable). */
export function serializeFilters(state: FilterState): string {
  const p = new URLSearchParams();
  if (state.q.trim()) p.set("q", state.q.trim());
  if (state.vis !== DEFAULT_FILTERS.vis) p.set("vis", state.vis);
  if (state.lang) p.set("lang", state.lang);
  if (state.owner) p.set("owner", state.owner);
  if (state.forks) p.set("forks", "1");
  if (state.archived) p.set("archived", "1");
  if (state.site) p.set("site", "1");
  if (state.sort !== DEFAULT_FILTERS.sort) p.set("sort", state.sort);
  if (state.view !== DEFAULT_FILTERS.view) p.set("view", state.view);
  return p.toString();
}

function matchesQuery(repo: RepoSummary, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    repo.nameWithOwner.toLowerCase().includes(needle) ||
    (repo.description?.toLowerCase().includes(needle) ?? false) ||
    repo.topics.some((t) => t.toLowerCase().includes(needle))
  );
}

function pushedTime(r: RepoSummary): number {
  return r.pushedAt ? Date.parse(r.pushedAt) : Number.NEGATIVE_INFINITY;
}

const byName = (a: RepoSummary, b: RepoSummary) =>
  a.nameWithOwner.localeCompare(b.nameWithOwner, "fr", { sensitivity: "base" });

const COMPARATORS: Record<SortKey, (a: RepoSummary, b: RepoSummary) => number> = {
  pushed: (a, b) => pushedTime(b) - pushedTime(a) || byName(a, b),
  stars: (a, b) => b.stars - a.stars || byName(a, b),
  name: byName,
  issues: (a, b) => b.openIssues - a.openIssues || byName(a, b),
};

export function applyFilters(repos: readonly RepoSummary[], f: FilterState): RepoSummary[] {
  const q = f.q.trim();
  return repos
    .filter((r) => {
      if (!f.forks && r.isFork) return false;
      if (!f.archived && r.isArchived) return false;
      if (f.site && !r.siteUrl) return false;
      if (f.vis === "public" && r.visibility !== "public") return false;
      if (f.vis === "private" && r.visibility === "public") return false;
      if (f.lang === NO_LANGUAGE && r.primaryLanguage) return false;
      if (f.lang && f.lang !== NO_LANGUAGE && r.primaryLanguage?.name !== f.lang) return false;
      if (f.owner && r.owner.toLowerCase() !== f.owner.toLowerCase()) return false;
      return matchesQuery(r, q);
    })
    .sort(COMPARATORS[f.sort]);
}

/** Options disponibles pour les listes déroulantes. */
export function filterOptions(repos: readonly RepoSummary[]): { languages: string[]; owners: string[]; hasUntyped: boolean } {
  const languages = new Set<string>();
  const owners = new Set<string>();
  let hasUntyped = false;
  for (const r of repos) {
    if (r.primaryLanguage) languages.add(r.primaryLanguage.name);
    else hasUntyped = true;
    owners.add(r.owner);
  }
  const sortFr = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" });
  return { languages: [...languages].sort(sortFr), owners: [...owners].sort(sortFr), hasUntyped };
}
