import "server-only";

import { graphql, GraphqlResponseError } from "@octokit/graphql";
import { request } from "@octokit/request";
import { GitHubError, redact } from "./errors";
import { recordRateLimit } from "./rate-limit";
import {
  isRateLimit,
  MAX_ATTEMPTS,
  MAX_WAIT_MS,
  retryDelayMs,
  shouldRetryStatus,
  sleep,
  type HeaderBag,
} from "./retry";
import { getToken } from "./token";
import type { GqlRateLimit } from "./types";

const USER_AGENT = "local-github-dashboard";
const TIMEOUT_MS = 30_000;

/** Types d'erreurs GraphQL « partielles » tolérées : on garde les données reçues. */
const TOLERATED_PARTIAL_ERRORS = new Set(["FORBIDDEN", "NOT_FOUND"]);

interface HttpLikeError {
  status: number;
  message: string;
  response?: { headers?: HeaderBag };
}

function isHttpLikeError(err: unknown): err is HttpLikeError {
  return (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof (err as { status: unknown }).status === "number" &&
    "message" in err
  );
}

function toGitHubError(status: number, message: string, headers: HeaderBag | undefined): GitHubError {
  const clean = redact(message);
  if (isRateLimit(status, headers, message)) {
    const reset = headers?.["x-ratelimit-reset"];
    const when = reset ? ` Réinitialisation à ${new Date(Number(reset) * 1000).toLocaleTimeString("fr-FR")}.` : "";
    return new GitHubError("rate_limited", `Limite de requêtes GitHub atteinte.${when}`, status);
  }
  if (status === 401) {
    return new GitHubError("unauthorized", "Token GitHub invalide ou expiré (401).", status);
  }
  if (status === 403) {
    return new GitHubError("forbidden", `Accès refusé par GitHub (403) : ${clean}`, status);
  }
  if (status === 404) {
    return new GitHubError("not_found", "Ressource introuvable sur GitHub (404).", status);
  }
  return new GitHubError("unknown", `Erreur GitHub (${status}) : ${clean}`, status);
}

/**
 * Exécute `fn` avec backoff sur 403/429 (rate limit) et 502/503/504.
 * Toute erreur sortante est une GitHubError nettoyée.
 */
async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      if (err instanceof GitHubError) throw err;

      if (isHttpLikeError(err)) {
        const headers = err.response?.headers;
        const retryable =
          shouldRetryStatus(err.status) && (err.status !== 403 || isRateLimit(err.status, headers, err.message));
        if (retryable && attempt < MAX_ATTEMPTS) {
          const wait = retryDelayMs(attempt, headers);
          if (wait <= MAX_WAIT_MS) {
            console.warn(`[github] ${label} : HTTP ${err.status}, nouvelle tentative dans ${Math.round(wait / 1000)} s`);
            await sleep(wait);
            continue;
          }
        }
        throw toGitHubError(err.status, err.message, headers);
      }

      // Erreur réseau / timeout : on retente aussi, sans exposer le détail.
      if (attempt < MAX_ATTEMPTS) {
        const wait = retryDelayMs(attempt, undefined);
        console.warn(`[github] ${label} : erreur réseau, nouvelle tentative dans ${Math.round(wait / 1000)} s`);
        await sleep(wait);
        continue;
      }
      throw new GitHubError("network", "Impossible de joindre l'API GitHub (réseau ou délai dépassé).");
    }
  }
}

/**
 * Requête GraphQL typée. Si la réponse contient un champ `rateLimit`, il est enregistré
 * pour l'affichage dans le footer.
 */
export async function gql<T extends { rateLimit?: GqlRateLimit | null }>(
  label: string,
  query: string,
  variables: Record<string, string | number | boolean | null> = {},
): Promise<T> {
  const token = await getToken();
  const client = graphql.defaults({
    headers: { authorization: `bearer ${token}`, "user-agent": USER_AGENT },
  });

  const data = await withRetry(label, async () => {
    try {
      return await client<T>(query, { ...variables, request: { signal: AbortSignal.timeout(TIMEOUT_MS) } });
    } catch (err: unknown) {
      if (err instanceof GraphqlResponseError) {
        const errors = err.errors ?? [];
        if (errors.some((e) => e.type === "RATE_LIMITED")) {
          throw new GitHubError("rate_limited", "Quota GraphQL GitHub épuisé. Réessaie après la réinitialisation.", 403);
        }
        const partial = err.data as T | undefined;
        if (partial && errors.every((e) => TOLERATED_PARTIAL_ERRORS.has(e.type))) {
          console.warn(`[github] ${label} : ${errors.length} champ(s) inaccessible(s) ignoré(s) (permissions du token).`);
          return partial;
        }
        const first = errors[0];
        if (first?.type === "NOT_FOUND") {
          throw new GitHubError("not_found", "Dépôt introuvable ou inaccessible avec ce token.", 404);
        }
        throw new GitHubError("unknown", `Erreur GraphQL : ${redact(first?.message ?? "inconnue")}`);
      }
      throw err;
    }
  });

  recordRateLimit(data.rateLimit);
  return data;
}

/**
 * GET REST renvoyant le corps brut (texte). Utilisé uniquement pour le README,
 * que GraphQL ne sait pas localiser de façon générique. Retourne null sur 404.
 */
export async function restGetRaw(
  label: string,
  route: "GET /repos/{owner}/{repo}/readme",
  params: { owner: string; repo: string },
): Promise<string | null> {
  const token = await getToken();
  try {
    return await withRetry(label, async () => {
      const res = await request(route, {
        ...params,
        headers: {
          authorization: `bearer ${token}`,
          "user-agent": USER_AGENT,
          accept: "application/vnd.github.raw+json",
        },
        request: { signal: AbortSignal.timeout(TIMEOUT_MS) },
      });
      const body: unknown = res.data;
      return typeof body === "string" ? body : null;
    });
  } catch (err: unknown) {
    if (err instanceof GitHubError && err.kind === "not_found") return null;
    throw err;
  }
}
