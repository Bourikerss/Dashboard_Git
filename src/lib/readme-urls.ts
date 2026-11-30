/**
 * Réécriture des URLs relatives d'un README (fonction pure).
 * - images  → https://raw.githubusercontent.com/{owner}/{repo}/{branche}/{chemin}
 * - liens   → https://github.com/{owner}/{repo}/blob/{branche}/{chemin}
 * Les URLs absolues, protocol-relative, mailto: et ancres (#…) sont conservées.
 */

export interface ReadmeContext {
  owner: string;
  repo: string;
  /** Branche par défaut ; « HEAD » si inconnue. */
  branch: string;
  /** Dossier du README dans le dépôt ("" à la racine, ex. "docs"). */
  dir: string;
}

const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function encodePath(path: string): string {
  return path
    .split("/")
    .map((seg) => encodeURIComponent(decodeURIComponentSafe(seg)))
    .join("/");
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** Résout `url` par rapport au dossier du README ; renvoie le chemin dans le dépôt + suffixe (?query#hash). */
export function resolveRepoPath(url: string, dir: string): { path: string; suffix: string } {
  // Base fictive : la résolution gère « ./ », « ../ » et les chemins commençant par « / » (racine du dépôt).
  const base = new URL(`https://repo.invalid/${dir ? `${dir.replace(/^\/+|\/+$/g, "")}/` : ""}`);
  const resolved = new URL(url, base);
  return { path: resolved.pathname.replace(/^\/+/, ""), suffix: `${resolved.search}${resolved.hash}` };
}

export function rewriteReadmeUrl(url: string, kind: "image" | "link", ctx: ReadmeContext): string {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("#") || ABSOLUTE.test(trimmed)) return trimmed;

  const { path, suffix } = resolveRepoPath(trimmed, ctx.dir);
  const owner = encodeURIComponent(ctx.owner);
  const repo = encodeURIComponent(ctx.repo);
  const branch = encodePath(ctx.branch);
  const p = encodePath(path);

  return kind === "image"
    ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${p}${suffix}`
    : `https://github.com/${owner}/${repo}/blob/${branch}/${p}${suffix}`;
}
