import { describe, expect, it } from "vitest";
import { applyFilters, DEFAULT_FILTERS, NO_LANGUAGE, parseFilters, serializeFilters } from "@/lib/filters";
import { repo } from "./fixtures";

const ts = { name: "TypeScript", color: "#3178c6", bytes: 1 };
const py = { name: "Python", color: "#3572A5", bytes: 1 };

const repos = [
  repo({ name: "alpha", stars: 5, openIssues: 1, pushedAt: "2026-11-01T00:00:00Z", primaryLanguage: ts, topics: ["dashboard"] }),
  repo({ name: "beta", stars: 10, openIssues: 4, pushedAt: "2026-10-01T00:00:00Z", primaryLanguage: py, visibility: "private" }),
  repo({ name: "empty", pushedAt: null, isEmpty: true }),
  repo({ name: "forked", isFork: true, pushedAt: "2026-11-20T00:00:00Z" }),
  repo({ name: "old", isArchived: true, owner: "my-org", ownerType: "organization", description: "Vieux projet" }),
];

const names = (list: { name: string }[]) => list.map((r) => r.name);

describe("parseFilters / serializeFilters", () => {
  it("aller-retour URL et valeurs par défaut omises", () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe("");
    const state = { ...DEFAULT_FILTERS, q: "dash", vis: "private" as const, forks: true, sort: "stars" as const };
    const qs = serializeFilters(state);
    expect(parseFilters(new URLSearchParams(qs))).toEqual(state);
  });

  it("ignore les valeurs invalides", () => {
    const f = parseFilters(new URLSearchParams("sort=hack&vis=nope&view=grid"));
    expect(f.sort).toBe("pushed");
    expect(f.vis).toBe("all");
    expect(f.view).toBe("table");
  });
});

describe("applyFilters", () => {
  it("masque forks et archivés par défaut, tri par dernier push (null en dernier)", () => {
    expect(names(applyFilters(repos, DEFAULT_FILTERS))).toEqual(["alpha", "beta", "empty"]);
  });

  it("inclut forks et archivés sur demande", () => {
    const res = applyFilters(repos, { ...DEFAULT_FILTERS, forks: true, archived: true });
    expect(res).toHaveLength(5);
    expect(names(res).at(-1)).toBe("empty");
  });

  it("recherche dans nom, description et topics", () => {
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, q: "dashboard" }))).toEqual(["alpha"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, q: "vieux", archived: true }))).toEqual(["old"]);
  });

  it("filtre « avec un site »", () => {
    const withSite = [...repos, repo({ name: "site", siteUrl: "https://me.github.io/site/" })];
    expect(names(applyFilters(withSite, { ...DEFAULT_FILTERS, site: true }))).toEqual(["site"]);
    expect(serializeFilters({ ...DEFAULT_FILTERS, site: true })).toBe("site=1");
  });

  it("filtre visibilité, langage et propriétaire", () => {
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, vis: "private" }))).toEqual(["beta"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, lang: "Python" }))).toEqual(["beta"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, lang: NO_LANGUAGE }))).toEqual(["empty"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, owner: "my-org", archived: true }))).toEqual(["old"]);
  });

  it("trie par étoiles, issues et nom", () => {
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, sort: "stars" }))).toEqual(["beta", "alpha", "empty"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, sort: "issues" }))).toEqual(["beta", "alpha", "empty"]);
    expect(names(applyFilters(repos, { ...DEFAULT_FILTERS, sort: "name" }))).toEqual(["alpha", "beta", "empty"]);
  });
});
