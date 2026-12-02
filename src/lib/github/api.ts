import "server-only";

import { cached } from "@/lib/cache";
import { isHiddenRepo } from "@/lib/hidden-repos";
import { IS_STATIC_SITE } from "@/lib/site-mode";
import { gql, restGet } from "./client";
import { GitHubError } from "./errors";
import { normalizeContributions, normalizeRepo, normalizeRepoDetail, parseReadme } from "./normalize";
import {
  CONTRIBUTIONS_QUERY,
  PUBLIC_CONTRIBUTIONS_QUERY,
  PUBLIC_REPOS_QUERY,
  REPO_DETAIL_QUERY,
  REPOS_PAGE_SIZE,
  REPOS_QUERY,
} from "./queries";
import type {
  ContributionCalendar,
  DashboardData,
  GqlContributions,
  GqlRepoDetail,
  GqlReposPage,
  RepoDetail,
  RepoSummary,
} from "./types";

const MAX_PAGES = 100; // garde-fou : 5 000 dépôts

/** Login dont on publie les dépôts publics (mode site statique). */
function publicLogin(): string {
  const login = (process.env.DASHBOARD_LOGIN || process.env.GITHUB_REPOSITORY_OWNER || "").trim();
  if (!login) {
    throw new GitHubError("missing_token", "Mode site statique : définis DASHBOARD_LOGIN (ton identifiant GitHub).");
  }
  return login;
}

/** Tous les dépôts (perso + organisations), avec pagination complète. */
async function fetchAllRepos(): Promise<{ viewer: string; repos: RepoSummary[] }> {
  const repos: RepoSummary[] = [];
  let after: string | null = null;
  let viewer = "";

  for (let page = 0; page < MAX_PAGES; page++) {
    const data: GqlReposPage = IS_STATIC_SITE
      ? await gql<GqlReposPage>(`repos publics page ${page + 1}`, PUBLIC_REPOS_QUERY, {
          login: publicLogin(),
          first: REPOS_PAGE_SIZE,
          after,
        })
      : await gql<GqlReposPage>(`repos page ${page + 1}`, REPOS_QUERY, { first: REPOS_PAGE_SIZE, after });
    viewer = data.viewer.login;
    const conn = data.viewer.repositories;
    for (const node of conn.nodes) {
      // Site statique public : jamais de dépôt privé, même si le token y a accès.
      if (!node || isHiddenRepo(node.name)) continue;
      if (!IS_STATIC_SITE || node.visibility === "PUBLIC") repos.push(normalizeRepo(node));
    }
    if (!conn.pageInfo.hasNextPage || !conn.pageInfo.endCursor) break;
    after = conn.pageInfo.endCursor;
  }

  return { viewer, repos };
}

async function fetchContributions(): Promise<ContributionCalendar | null> {
  if (!IS_STATIC_SITE) {
    return normalizeContributions(await gql<GqlContributions>("contributions", CONTRIBUTIONS_QUERY));
  }
  // Site statique : la heatmap est un bonus, son absence ne doit pas bloquer la publication.
  try {
    return normalizeContributions(
      await gql<GqlContributions>("contributions publiques", PUBLIC_CONTRIBUTIONS_QUERY, { login: publicLogin() }),
    );
  } catch (err: unknown) {
    console.warn(`[github] contributions indisponibles : ${err instanceof Error ? err.message : "erreur inconnue"}`);
    return null;
  }
}

export function getDashboardData(): Promise<DashboardData> {
  return cached("dashboard", async () => {
    const [{ viewer, repos }, contributions] = await Promise.all([fetchAllRepos(), fetchContributions()]);
    return { viewer, repos, contributions, fetchedAt: new Date().toISOString() };
  });
}

const SEGMENT = /^[A-Za-z0-9_.-]{1,100}$/;

export function getRepoDetail(owner: string, name: string): Promise<RepoDetail> {
  if (!SEGMENT.test(owner) || !SEGMENT.test(name) || isHiddenRepo(name)) {
    return Promise.reject(new GitHubError("not_found", "Nom de dépôt invalide.", 404));
  }
  return cached(`repo:${owner.toLowerCase()}/${name.toLowerCase()}`, async () => {
    const [data, readme] = await Promise.all([
      gql<GqlRepoDetail>(`repo ${owner}/${name}`, REPO_DETAIL_QUERY, { owner, name }),
      restGet(`readme ${owner}/${name}`, "GET /repos/{owner}/{repo}/readme", { owner, repo: name }),
    ]);
    if (!data.repository || (IS_STATIC_SITE && data.repository.visibility !== "PUBLIC")) {
      throw new GitHubError("not_found", "Dépôt introuvable ou inaccessible avec ce token.", 404);
    }
    return normalizeRepoDetail(data.repository, parseReadme(readme));
  });
}
