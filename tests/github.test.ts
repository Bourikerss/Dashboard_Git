import { describe, expect, it } from "vitest";
import { redact } from "@/lib/github/errors";
import { normalizeRepo, toCiStatus } from "@/lib/github/normalize";
import { isRateLimit, retryDelayMs } from "@/lib/github/retry";
import type { GqlRepoNode } from "@/lib/github/types";

describe("retry", () => {
  it("détecte un rate limit sur 429 et sur 403 avec en-têtes", () => {
    expect(isRateLimit(429, {}, "")).toBe(true);
    expect(isRateLimit(403, { "retry-after": "5" }, "")).toBe(true);
    expect(isRateLimit(403, { "x-ratelimit-remaining": "0" }, "")).toBe(true);
    expect(isRateLimit(403, {}, "Resource not accessible by personal access token")).toBe(false);
  });

  it("respecte retry-after, puis x-ratelimit-reset, sinon exponentiel", () => {
    expect(retryDelayMs(1, { "retry-after": "3" })).toBe(3000);
    const now = 1_000_000_000_000;
    expect(retryDelayMs(1, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(now / 1000 + 10) }, now)).toBe(11_000);
    expect([1, 2, 3].map((a) => retryDelayMs(a, undefined))).toEqual([1000, 2000, 4000]);
  });
});

describe("redact", () => {
  it("masque les tokens GitHub", () => {
    expect(redact("bad gho_abcdefghijklmnopqrstuvwxyz0123 here")).toBe("bad [REDACTED] here");
    expect(redact("github_pat_11ABCDEFGHIJKLMNOPQRSTUVWXYZ")).toBe("[REDACTED]");
  });
});

describe("normalize", () => {
  it("mappe les états CI", () => {
    expect(toCiStatus("SUCCESS")).toBe("success");
    expect(toCiStatus("ERROR")).toBe("failure");
    expect(toCiStatus("EXPECTED")).toBe("pending");
    expect(toCiStatus(null)).toBe("none");
  });

  it("supporte un dépôt vide (pushedAt et defaultBranchRef null)", () => {
    const node: GqlRepoNode = {
      id: "1",
      name: "vide",
      nameWithOwner: "me/vide",
      url: "https://github.com/me/vide",
      description: null,
      visibility: "PRIVATE",
      isFork: false,
      isArchived: false,
      isEmpty: true,
      stargazerCount: 0,
      forkCount: 0,
      pushedAt: null,
      owner: { __typename: "User", login: "me" },
      primaryLanguage: null,
      repositoryTopics: { nodes: [] },
      issues: { totalCount: 0 },
      pullRequests: { totalCount: 0 },
      languages: { totalSize: 0, edges: [] },
      defaultBranchRef: null,
    };
    const r = normalizeRepo(node);
    expect(r.pushedAt).toBeNull();
    expect(r.ci).toBe("none");
    expect(r.defaultBranch).toBeNull();
    expect(r.visibility).toBe("private");
  });
});
