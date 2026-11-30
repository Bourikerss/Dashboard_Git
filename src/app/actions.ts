"use server";

import { refresh } from "next/cache";
import { clearCache } from "@/lib/cache";
import { requireAuth } from "@/lib/require-auth";

/** Bouton « Rafraîchir » : vide le cache mémoire puis re-rend la page courante. */
export async function refreshData(): Promise<void> {
  await requireAuth();
  clearCache();
  refresh();
}
