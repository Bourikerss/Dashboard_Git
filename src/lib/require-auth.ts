import "server-only";

import { headers } from "next/headers";
import { checkAuth } from "@/lib/basic-auth";

/**
 * Seconde vérification côté serveur (en plus du proxy), avant toute lecture GitHub.
 * Lève une erreur si la requête n'est pas authentifiée.
 */
export async function requireAuth(): Promise<void> {
  const h = await headers();
  const decision = await checkAuth(h.get("authorization"));
  if (decision !== "allow") {
    throw new Error("Accès non autorisé.");
  }
}
