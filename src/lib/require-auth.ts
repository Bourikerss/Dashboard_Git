import "server-only";

import { headers } from "next/headers";
import { checkAuth } from "@/lib/basic-auth";
import { IS_STATIC_SITE } from "@/lib/site-mode";

/**
 * Seconde vérification côté serveur (en plus du proxy), avant toute lecture GitHub.
 * Lève une erreur si la requête n'est pas authentifiée.
 *
 * En mode site statique, il n'y a pas de requête (HTML généré au build, données publiques
 * uniquement) : rien à vérifier.
 */
export async function requireAuth(): Promise<void> {
  if (IS_STATIC_SITE) return;
  const h = await headers();
  const decision = await checkAuth(h.get("authorization"));
  if (decision !== "allow") {
    throw new Error("Accès non autorisé.");
  }
}
