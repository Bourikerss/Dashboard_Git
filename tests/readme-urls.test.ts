import { describe, expect, it } from "vitest";
import { rewriteReadmeUrl, type ReadmeContext } from "@/lib/readme-urls";

const root: ReadmeContext = { owner: "me", repo: "proj", branch: "main", dir: "" };
const docs: ReadmeContext = { ...root, dir: "docs" };

describe("rewriteReadmeUrl", () => {
  it("images relatives → raw.githubusercontent.com", () => {
    expect(rewriteReadmeUrl("img/logo.png", "image", root)).toBe("https://raw.githubusercontent.com/me/proj/main/img/logo.png");
    expect(rewriteReadmeUrl("./a b.png", "image", root)).toBe("https://raw.githubusercontent.com/me/proj/main/a%20b.png");
    expect(rewriteReadmeUrl("/assets/x.svg", "image", docs)).toBe("https://raw.githubusercontent.com/me/proj/main/assets/x.svg");
    expect(rewriteReadmeUrl("../shot.png", "image", docs)).toBe("https://raw.githubusercontent.com/me/proj/main/shot.png");
  });

  it("liens relatifs → github.com/…/blob/…, query et ancre conservées", () => {
    expect(rewriteReadmeUrl("CONTRIBUTING.md", "link", root)).toBe("https://github.com/me/proj/blob/main/CONTRIBUTING.md");
    expect(rewriteReadmeUrl("guide.md#install", "link", docs)).toBe("https://github.com/me/proj/blob/main/docs/guide.md#install");
    expect(rewriteReadmeUrl("src/?plain=1", "link", root)).toBe("https://github.com/me/proj/blob/main/src/?plain=1");
  });

  it("laisse intactes les URLs absolues et les ancres", () => {
    for (const u of ["https://example.com/a.png", "//cdn.example.com/x", "mailto:a@b.c", "#usage"]) {
      expect(rewriteReadmeUrl(u, "image", root)).toBe(u);
      expect(rewriteReadmeUrl(u, "link", root)).toBe(u);
    }
  });

  it("encode les branches avec des slashs segment par segment", () => {
    expect(rewriteReadmeUrl("a.png", "image", { ...root, branch: "feat/x" })).toBe(
      "https://raw.githubusercontent.com/me/proj/feat/x/a.png",
    );
  });
});
