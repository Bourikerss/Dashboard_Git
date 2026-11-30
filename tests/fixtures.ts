import type { RepoSummary } from "@/lib/github/types";

export function repo(overrides: Partial<RepoSummary> = {}): RepoSummary {
  const name = overrides.name ?? "demo";
  const owner = overrides.owner ?? "me";
  return {
    id: `${owner}/${name}`,
    name,
    nameWithOwner: `${owner}/${name}`,
    owner,
    ownerType: "user",
    url: `https://github.com/${owner}/${name}`,
    description: null,
    visibility: "public",
    isFork: false,
    isArchived: false,
    isEmpty: false,
    stars: 0,
    forks: 0,
    openIssues: 0,
    openPullRequests: 0,
    pushedAt: "2026-11-01T00:00:00Z",
    primaryLanguage: null,
    languages: [],
    topics: [],
    defaultBranch: "main",
    ci: "none",
    siteUrl: null,
    ...overrides,
  };
}
