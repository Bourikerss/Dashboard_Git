import "server-only";

import { LocalTime } from "@/components/LocalTime";
import { formatNumber } from "@/lib/format";
import { getRateLimit } from "@/lib/github/rate-limit";
import { IS_STATIC_SITE } from "@/lib/site-mode";

/** Quota GraphQL restant (dernière valeur observée). Rendu après le chargement des données. */
export function Footer() {
  if (IS_STATIC_SITE) {
    // Fourni automatiquement par GitHub Actions (« propriétaire/dépôt »).
    const sourceRepo = process.env.GITHUB_REPOSITORY;
    return (
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted">
        <span>Dépôts publics uniquement · données régénérées toutes les heures</span>
        {sourceRepo && (
          <a href={`https://github.com/${sourceRepo}`} className="hover:text-text hover:underline">
            Code source
          </a>
        )}
      </footer>
    );
  }

  const rl = getRateLimit();
  const ratio = rl ? rl.remaining / rl.limit : 1;

  return (
    <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted">
      <span>Lecture seule · données mises en cache 5 min</span>
      {rl ? (
        <span className={ratio < 0.1 ? "font-medium text-danger" : undefined}>
          Quota API GraphQL : {formatNumber(rl.remaining)} / {formatNumber(rl.limit)} · réinitialisation à{" "}
          <LocalTime iso={rl.resetAt} />
        </span>
      ) : (
        <span>Quota API : inconnu</span>
      )}
    </footer>
  );
}
