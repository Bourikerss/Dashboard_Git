"use server";

import { refresh } from "next/cache";
import { clearCache } from "@/lib/cache";

/** Bouton « Rafraîchir » : vide le cache mémoire puis re-rend la page courante. */
export async function refreshData(): Promise<void> {
  clearCache();
  refresh();
}
