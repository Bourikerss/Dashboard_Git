import { describe, expect, it } from "vitest";
import { checkAuth, parseBasicAuth, readAuthConfig, safeEqual } from "@/lib/basic-auth";

const basic = (user: string, pass: string) => `Basic ${Buffer.from(`${user}:${pass}`, "utf8").toString("base64")}`;

describe("readAuthConfig", () => {
  it("identifiant par défaut « admin », détection de Vercel", () => {
    expect(readAuthConfig({ DASHBOARD_PASSWORD: "s3cret" })).toEqual({ user: "admin", password: "s3cret", hosted: false });
    expect(readAuthConfig({ VERCEL: "1" })).toEqual({ user: "admin", password: null, hosted: true });
  });
});

describe("parseBasicAuth", () => {
  it("décode identifiant et mot de passe (UTF-8, « : » dans le mot de passe)", () => {
    expect(parseBasicAuth(basic("max", "pa:ss-é"))).toEqual({ user: "max", password: "pa:ss-é" });
  });
  it("rejette les en-têtes invalides", () => {
    expect(parseBasicAuth(null)).toBeNull();
    expect(parseBasicAuth("Bearer abc")).toBeNull();
    expect(parseBasicAuth("Basic !!!")).toBeNull();
    expect(parseBasicAuth(`Basic ${Buffer.from("sans-separateur").toString("base64")}`)).toBeNull();
  });
});

describe("safeEqual", () => {
  it("compare correctement, longueurs différentes comprises", async () => {
    expect(await safeEqual("abc", "abc")).toBe(true);
    expect(await safeEqual("abc", "abd")).toBe(false);
    expect(await safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("checkAuth", () => {
  const cfg = { user: "max", password: "s3cret", hosted: true };

  it("autorise avec les bons identifiants", async () => {
    expect(await checkAuth(basic("max", "s3cret"), cfg)).toBe("allow");
  });
  it("demande une authentification sinon", async () => {
    expect(await checkAuth(null, cfg)).toBe("challenge");
    expect(await checkAuth(basic("max", "faux"), cfg)).toBe("challenge");
    expect(await checkAuth(basic("autre", "s3cret"), cfg)).toBe("challenge");
  });
  it("sans mot de passe : libre en local, refusé sur Vercel", async () => {
    expect(await checkAuth(null, { user: "admin", password: null, hosted: false })).toBe("allow");
    expect(await checkAuth(basic("x", "y"), { user: "admin", password: null, hosted: true })).toBe("misconfigured");
  });
});
