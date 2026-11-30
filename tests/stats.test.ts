import { describe, expect, it } from "vitest";
import { aggregateLanguages, computeKpis, isActive, isDormant, OTHER_LANGUAGES } from "@/lib/stats";
import { repo } from "./fixtures";

const NOW = Date.parse("2026-11-30T12:00:00Z");

describe("isActive / isDormant", () => {
  it("actif si push < 30 jours", () => {
    expect(isActive("2026-11-20T00:00:00Z", NOW)).toBe(true);
    expect(isActive("2026-10-01T00:00:00Z", NOW)).toBe(false);
  });

  it("dormant si aucun push depuis plus de 6 mois", () => {
    expect(isDormant("2026-05-01T00:00:00Z", NOW)).toBe(true);
    expect(isDormant("2026-06-15T00:00:00Z", NOW)).toBe(false);
  });

  it("pushedAt null (dépôt vide) : dormant, pas actif, sans erreur", () => {
    expect(isDormant(null, NOW)).toBe(true);
    expect(isActive(null, NOW)).toBe(false);
  });
});

describe("computeKpis", () => {
  it("additionne visibilités, étoiles, issues, PR, actifs et dormants", () => {
    const k = computeKpis(
      [
        repo({ name: "a", stars: 3, openIssues: 2, openPullRequests: 1, pushedAt: "2026-11-25T00:00:00Z" }),
        repo({ name: "b", visibility: "private", stars: 1, pushedAt: "2025-01-01T00:00:00Z" }),
        repo({ name: "c", visibility: "private", pushedAt: null, isEmpty: true }),
      ],
      NOW,
    );
    expect(k).toEqual({
      total: 3,
      public: 1,
      private: 2,
      internal: 0,
      stars: 4,
      openIssues: 2,
      openPullRequests: 1,
      active: 1,
      dormant: 2,
    });
  });
});

describe("aggregateLanguages", () => {
  it("pondère par octets et exclut les forks par défaut", () => {
    const res = aggregateLanguages([
      repo({ name: "a", languages: [{ name: "TS", color: "#3178c6", bytes: 100 }, { name: "CSS", color: null, bytes: 10 }] }),
      repo({ name: "b", languages: [{ name: "CSS", color: null, bytes: 50 }] }),
      repo({ name: "f", isFork: true, languages: [{ name: "Go", color: null, bytes: 1000 }] }),
    ]);
    expect(res.map((l) => [l.name, l.bytes])).toEqual([
      ["TS", 100],
      ["CSS", 60],
    ]);
  });

  it("regroupe la traîne dans « Autres »", () => {
    const langs = Array.from({ length: 5 }, (_, i) => ({ name: `L${i}`, color: null, bytes: 10 - i }));
    const res = aggregateLanguages([repo({ languages: langs })], { top: 2 });
    expect(res).toHaveLength(3);
    expect(res[2]).toEqual({ name: OTHER_LANGUAGES, color: null, bytes: 8 + 7 + 6 });
  });
});
