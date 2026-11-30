"use client";

import { useTransition } from "react";
import { refreshData } from "@/app/actions";
import { LocalTime } from "@/components/LocalTime";
import { IS_STATIC_SITE } from "@/lib/site-mode";

export function RefreshButton({ fetchedAt }: { fetchedAt?: string }) {
  const [pending, startTransition] = useTransition();

  // Site statique : pas de serveur à interroger, les données sont régénérées toutes les heures.
  if (IS_STATIC_SITE) {
    return fetchedAt ? (
      <span className="text-xs text-muted">
        Données du <LocalTime iso={fetchedAt} withDate />
      </span>
    ) : null;
  }

  return (
    <div className="flex items-center gap-3">
      {fetchedAt && (
        <span className="hidden text-xs text-muted sm:inline">
          Données de <LocalTime iso={fetchedAt} />
        </span>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => refreshData())}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2 disabled:opacity-60"
      >
        <span aria-hidden className={pending ? "inline-block animate-spin" : "inline-block"}>
          ↻
        </span>
        {pending ? "Rafraîchissement…" : "Rafraîchir"}
      </button>
    </div>
  );
}
