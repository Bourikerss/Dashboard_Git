import { describe, expect, it } from "vitest";
import { isHiddenRepo } from "@/lib/hidden-repos";

describe("isHiddenRepo", () => {
  it("masque les dépôts listés, sans tenir compte de la casse", () => {
    expect(isHiddenRepo("Th-a")).toBe(true);
    expect(isHiddenRepo("th-A")).toBe(true);
    expect(isHiddenRepo("surprise")).toBe(true);
    expect(isHiddenRepo("surprisee")).toBe(true);
    expect(isHiddenRepo("portfolio")).toBe(false);
  });
});
