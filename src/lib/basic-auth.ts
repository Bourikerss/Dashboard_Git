/**
 * Authentification HTTP Basic (identifiant + mot de passe définis par variables d'environnement).
 *
 * - DASHBOARD_PASSWORD défini      → identifiant/mot de passe exigés partout.
 * - DASHBOARD_PASSWORD absent :
 *     - en local                   → accès libre (usage sur 127.0.0.1 uniquement) ;
 *     - sur Vercel (VERCEL=1)      → accès refusé : le site ne s'ouvre jamais sans protection.
 *
 * Uniquement des API Web (atob, TextEncoder, crypto.subtle) : fonctionne en Node comme en Edge.
 */

export const AUTH_REALM = "Dashboard GitHub";
const DEFAULT_USER = "admin";

export interface AuthConfig {
  user: string;
  password: string | null;
  /** Vrai sur un hébergement public (Vercel) : pas de mot de passe → accès refusé. */
  hosted: boolean;
}

export type AuthDecision = "allow" | "challenge" | "misconfigured";

export function readAuthConfig(env: Record<string, string | undefined> = process.env): AuthConfig {
  const password = env.DASHBOARD_PASSWORD?.trim() || null;
  const user = env.DASHBOARD_USER?.trim() || DEFAULT_USER;
  return { user, password, hosted: env.VERCEL === "1" };
}

export function parseBasicAuth(header: string | null): { user: string; password: string } | null {
  if (!header) return null;
  const match = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(header);
  if (!match?.[1]) return null;
  let decoded: string;
  try {
    const bin = atob(match[1]);
    decoded = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
  const sep = decoded.indexOf(":");
  if (sep < 0) return null;
  return { user: decoded.slice(0, sep), password: decoded.slice(sep + 1) };
}

/** Comparaison à temps constant (sur des empreintes SHA-256, donc indépendante de la longueur). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= (va[i] ?? 0) ^ (vb[i] ?? 0);
  return diff === 0;
}

export async function checkAuth(authorization: string | null, config: AuthConfig = readAuthConfig()): Promise<AuthDecision> {
  if (!config.password) return config.hosted ? "misconfigured" : "allow";
  const creds = parseBasicAuth(authorization);
  if (!creds) return "challenge";
  // Les deux comparaisons sont toujours faites (pas de court-circuit révélateur).
  const [userOk, passOk] = await Promise.all([safeEqual(creds.user, config.user), safeEqual(creds.password, config.password)]);
  return userOk && passOk ? "allow" : "challenge";
}
