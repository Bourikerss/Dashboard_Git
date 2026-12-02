/**
 * Dépôts retirés du dashboard (liste, KPIs, graphes, sites, fiches détail).
 * Noms de dépôt, insensibles à la casse, quel que soit le propriétaire.
 */
export const HIDDEN_REPOS: readonly string[] = ["Th-a", "surprise", "surprisee"];

const hidden = new Set(HIDDEN_REPOS.map((n) => n.toLowerCase()));

export function isHiddenRepo(name: string): boolean {
  return hidden.has(name.toLowerCase());
}
