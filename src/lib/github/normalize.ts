/** Conversion des réponses GraphQL brutes vers le modèle normalisé (fonctions pures). */

import type {
  CiStatus,
  ContributionCalendar,
  GqlContributions,
  GqlDeploymentFields,
  GqlLanguageConnection,
  GqlRepoDetail,
  GqlRepoNode,
  GqlRepositoryVisibility,
  GqlStatusState,
  LanguageShare,
  ReadmeFile,
  RepoDetail,
  RepoSummary,
  Visibility,
} from "./types";

export function toVisibility(v: GqlRepositoryVisibility): Visibility {
  switch (v) {
    case "PUBLIC":
      return "public";
    case "PRIVATE":
      return "private";
    case "INTERNAL":
      return "internal";
  }
}

export function toCiStatus(state: GqlStatusState | null | undefined): CiStatus {
  switch (state) {
    case "SUCCESS":
      return "success";
    case "FAILURE":
    case "ERROR":
      return "failure";
    case "PENDING":
    case "EXPECTED":
      return "pending";
    default:
      return "none";
  }
}

/** URL http(s) valide, sinon null (accepte « exemple.fr » sans schéma). */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const SITE_OK_STATES = new Set(["SUCCESS", "ACTIVE"]);
const PREVIEW_ENVIRONMENT = /preview|staging|dev|test/i;

/**
 * Adresse du site publié par le dépôt :
 * 1. le champ « Website » du dépôt s'il est renseigné ;
 * 2. sinon le déploiement réussi le plus récent (GitHub Pages, Vercel, Netlify…),
 *    en ignorant les environnements de prévisualisation (adresses éphémères).
 */
export function pickSiteUrl(fields: GqlDeploymentFields): string | null {
  const homepage = safeHttpUrl(fields.homepageUrl);
  if (homepage) return homepage;
  const deployments = fields.deployments?.nodes ?? [];
  for (let i = deployments.length - 1; i >= 0; i--) {
    const d = deployments[i];
    if (!d?.latestStatus || !SITE_OK_STATES.has(d.latestStatus.state)) continue;
    if (PREVIEW_ENVIRONMENT.test(d.environment ?? "")) continue;
    const url = safeHttpUrl(d.latestStatus.environmentUrl);
    if (url) return url;
  }
  return null;
}

export function toLanguages(conn: GqlLanguageConnection | null): LanguageShare[] {
  if (!conn) return [];
  return conn.edges.map((e) => ({ name: e.node.name, color: e.node.color, bytes: e.size }));
}

function topics(nodes: Array<{ topic: { name: string } }>): string[] {
  return nodes.map((n) => n.topic.name);
}

export function normalizeRepo(node: GqlRepoNode): RepoSummary {
  const languages = toLanguages(node.languages);
  const primary = node.primaryLanguage
    ? {
        name: node.primaryLanguage.name,
        color: node.primaryLanguage.color,
        bytes: languages.find((l) => l.name === node.primaryLanguage?.name)?.bytes ?? 0,
      }
    : null;

  return {
    id: node.id,
    name: node.name,
    nameWithOwner: node.nameWithOwner,
    owner: node.owner.login,
    ownerType: node.owner.__typename === "Organization" ? "organization" : "user",
    url: node.url,
    description: node.description,
    visibility: toVisibility(node.visibility),
    isFork: node.isFork,
    isArchived: node.isArchived,
    isEmpty: node.isEmpty,
    stars: node.stargazerCount,
    forks: node.forkCount,
    openIssues: node.issues.totalCount,
    openPullRequests: node.pullRequests.totalCount,
    pushedAt: node.pushedAt,
    primaryLanguage: primary,
    languages,
    topics: topics(node.repositoryTopics.nodes),
    defaultBranch: node.defaultBranchRef?.name ?? null,
    ci: toCiStatus(node.defaultBranchRef?.target?.statusCheckRollup?.state),
    siteUrl: pickSiteUrl(node),
  };
}

export function normalizeContributions(data: GqlContributions): ContributionCalendar {
  const cal = data.viewer.contributionsCollection.contributionCalendar;
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday })),
    ),
  };
}

type RawRepoDetail = NonNullable<GqlRepoDetail["repository"]>;

export function normalizeRepoDetail(repo: RawRepoDetail, readme: ReadmeFile | null): RepoDetail {
  const target = repo.defaultBranchRef?.target ?? null;
  const commits = (target?.history?.nodes ?? []).flatMap((c) =>
    c
      ? [
          {
            oid: c.oid,
            shortOid: c.abbreviatedOid,
            message: c.messageHeadline,
            date: c.committedDate,
            url: c.url,
            author: c.author?.user?.login ?? c.author?.name ?? "inconnu",
          },
        ]
      : [],
  );

  return {
    name: repo.name,
    owner: repo.owner.login,
    nameWithOwner: repo.nameWithOwner,
    url: repo.url,
    description: repo.description,
    siteUrl: pickSiteUrl(repo),
    visibility: toVisibility(repo.visibility),
    isArchived: repo.isArchived,
    isFork: repo.isFork,
    stars: repo.stargazerCount,
    forks: repo.forkCount,
    pushedAt: repo.pushedAt,
    topics: topics(repo.repositoryTopics.nodes),
    defaultBranch: repo.defaultBranchRef?.name ?? null,
    ci: toCiStatus(target?.statusCheckRollup?.state),
    languages: toLanguages(repo.languages),
    commits,
    issues: repo.issues.nodes.flatMap((i) =>
      i ? [{ number: i.number, title: i.title, url: i.url, createdAt: i.createdAt, author: i.author?.login ?? null }] : [],
    ),
    openIssuesCount: repo.issues.totalCount,
    pullRequests: repo.pullRequests.nodes.flatMap((p) =>
      p
        ? [
            {
              number: p.number,
              title: p.title,
              url: p.url,
              createdAt: p.createdAt,
              author: p.author?.login ?? null,
              isDraft: p.isDraft,
            },
          ]
        : [],
    ),
    openPullRequestsCount: repo.pullRequests.totalCount,
    releases: repo.releases.nodes.flatMap((r) =>
      r && !r.isDraft
        ? [{ name: r.name || r.tagName, tag: r.tagName, url: r.url, publishedAt: r.publishedAt, isPrerelease: r.isPrerelease }]
        : [],
    ),
    readme,
    fetchedAt: new Date().toISOString(),
  };
}

/** Valide et décode la réponse REST `GET /repos/{o}/{r}/readme` (contenu base64). */
export function parseReadme(body: unknown): ReadmeFile | null {
  if (typeof body !== "object" || body === null) return null;
  const { path, content, encoding } = body as Record<string, unknown>;
  if (typeof path !== "string" || typeof content !== "string") return null;
  const text = encoding === "base64" ? Buffer.from(content, "base64").toString("utf8") : content;
  return { path, content: text };
}
