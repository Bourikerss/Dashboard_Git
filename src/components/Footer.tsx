import "server-only";

import { formatNumber } from "@/lib/format";
import { getRateLimit } from "@/lib/github/rate-limit";

/** Quota GraphQL restant (dernière valeur observée). Rendu après le chargement des données. */
export function Footer() {
  const rl = getRateLimit();
  const reset = rl
    ? new Date(rl.resetAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : null;
  const ratio = rl ? rl.remaining / rl.limit : 1;

  return (
    <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted">
      <span>Lecture seule · données mises en cache 5 min</span>
      {rl ? (
        <span className={ratio < 0.1 ? "font-medium text-danger" : undefined}>
          Quota API GraphQL : {formatNumber(rl.remaining)} / {formatNumber(rl.limit)} · réinitialisation à {reset}
        </span>
      ) : (
        <span>Quota API : inconnu</span>
      )}
    </footer>
  );
}
