/**
 * Types des réponses brutes de l'API GraphQL v4 (uniquement les champs demandés)
 * et du modèle normalisé, sérialisable, transmis aux composants.
 */

/* ------------------------------------------------------------------ */
/* Réponses brutes GraphQL                                             */
/* ------------------------------------------------------------------ */

export interface GqlRateLimit {
  limit: number;
  remaining: number;
  resetAt: string;
  cost: number;
}

export interface GqlPageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface GqlLanguage {
  name: string;
  color: string | null;
}

export interface GqlLanguageConnection {
  totalSize: number;
  edges: Array<{ size: number; node: GqlLanguage }>;
}

export type GqlStatusState = "SUCCESS" | "FAILURE" | "ERROR" | "PENDING" | "EXPECTED";

export type GqlRepositoryVisibility = "PUBLIC" | "PRIVATE" | "INTERNAL";

export interface GqlDeployment {
  environment: string | null;
  latestStatus: { state: string; environmentUrl: string | null } | null;
}

export interface GqlDeploymentFields {
  homepageUrl: string | null;
  deployments: { nodes: Array<GqlDeployment | null> } | null;
}

export interface GqlRepoNode extends GqlDeploymentFields {
  id: string;
  name: string;
  nameWithOwner: string;
  url: string;
  description: string | null;
  visibility: GqlRepositoryVisibility;
  isFork: boolean;
  isArchived: boolean;
  isEmpty: boolean;
  stargazerCount: number;
  forkCount: number;
  pushedAt: string | null;
  owner: { __typename: "User" | "Organization"; login: string };
  primaryLanguage: GqlLanguage | null;
  repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
  issues: { totalCount: number };
  pullRequests: { totalCount: number };
  languages: GqlLanguageConnection | null;
  defaultBranchRef: {
    name: string;
    target: { __typename: string; statusCheckRollup?: { state: GqlStatusState } | null } | null;
  } | null;
}

export interface GqlReposPage {
  viewer: {
    login: string;
    repositories: {
      totalCount: number;
      pageInfo: GqlPageInfo;
      nodes: Array<GqlRepoNode | null>;
    };
  };
  rateLimit: GqlRateLimit | null;
}

export interface GqlContributionDay {
  date: string;
  contributionCount: number;
  weekday: number;
}

export interface GqlContributions {
  viewer: {
    login: string;
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: number;
        weeks: Array<{ contributionDays: GqlContributionDay[] }>;
      };
    };
  };
  rateLimit: GqlRateLimit | null;
}

export interface GqlCommitNode {
  oid: string;
  abbreviatedOid: string;
  messageHeadline: string;
  committedDate: string;
  url: string;
  author: { name: string | null; user: { login: string } | null } | null;
}

export interface GqlIssueLike {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  author: { login: string } | null;
}

export interface GqlRelease {
  name: string | null;
  tagName: string;
  url: string;
  publishedAt: string | null;
  isPrerelease: boolean;
  isDraft: boolean;
}

export interface GqlRepoDetail {
  repository: (GqlDeploymentFields & {
    name: string;
    nameWithOwner: string;
    url: string;
    description: string | null;
    visibility: GqlRepositoryVisibility;
    isArchived: boolean;
    isFork: boolean;
    stargazerCount: number;
    forkCount: number;
    pushedAt: string | null;
    owner: { login: string };
    repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
    languages: GqlLanguageConnection | null;
    issues: { totalCount: number; nodes: Array<GqlIssueLike | null> };
    pullRequests: { totalCount: number; nodes: Array<(GqlIssueLike & { isDraft: boolean }) | null> };
    releases: { totalCount: number; nodes: Array<GqlRelease | null> };
    defaultBranchRef: {
      name: string;
      target: {
        __typename: string;
        statusCheckRollup?: { state: GqlStatusState } | null;
        history?: { nodes: Array<GqlCommitNode | null> };
      } | null;
    } | null;
  }) | null;
  rateLimit: GqlRateLimit | null;
}

/* ------------------------------------------------------------------ */
/* Modèle normalisé (côté client)                                      */
/* ------------------------------------------------------------------ */

export type Visibility = "public" | "private" | "internal";
export type CiStatus = "success" | "failure" | "pending" | "none";

export interface LanguageShare {
  name: string;
  color: string | null;
  bytes: number;
}

export interface RepoSummary {
  id: string;
  name: string;
  nameWithOwner: string;
  owner: string;
  ownerType: "user" | "organization";
  url: string;
  description: string | null;
  visibility: Visibility;
  isFork: boolean;
  isArchived: boolean;
  isEmpty: boolean;
  stars: number;
  forks: number;
  openIssues: number;
  openPullRequests: number;
  /** null pour un dépôt vide (jamais poussé). */
  pushedAt: string | null;
  primaryLanguage: LanguageShare | null;
  languages: LanguageShare[];
  topics: string[];
  defaultBranch: string | null;
  ci: CiStatus;
  /** Adresse du site publié par le dépôt (homepage ou dernier déploiement réussi), sinon null. */
  siteUrl: string | null;
}

export interface ContributionDay {
  date: string;
  count: number;
  weekday: number;
}

export interface ContributionCalendar {
  total: number;
  weeks: ContributionDay[][];
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: string;
  /** Instant de la mesure (ISO). */
  observedAt: string;
}

export interface DashboardData {
  viewer: string;
  repos: RepoSummary[];
  /** null si indisponible (site statique uniquement). */
  contributions: ContributionCalendar | null;
  fetchedAt: string;
}

export interface CommitInfo {
  oid: string;
  shortOid: string;
  message: string;
  date: string;
  url: string;
  author: string;
}

export interface IssueInfo {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  author: string | null;
  isDraft?: boolean;
}

export interface ReleaseInfo {
  name: string;
  tag: string;
  url: string;
  publishedAt: string | null;
  isPrerelease: boolean;
}

export interface RepoDetail {
  name: string;
  owner: string;
  nameWithOwner: string;
  url: string;
  description: string | null;
  siteUrl: string | null;
  visibility: Visibility;
  isArchived: boolean;
  isFork: boolean;
  stars: number;
  forks: number;
  pushedAt: string | null;
  topics: string[];
  defaultBranch: string | null;
  ci: CiStatus;
  languages: LanguageShare[];
  commits: CommitInfo[];
  issues: IssueInfo[];
  openIssuesCount: number;
  pullRequests: IssueInfo[];
  openPullRequestsCount: number;
  releases: ReleaseInfo[];
  readme: ReadmeFile | null;
  fetchedAt: string;
}

export interface ReadmeFile {
  /** Chemin du README dans le dépôt (ex. "README.md", "docs/README.md"). */
  path: string;
  content: string;
}
