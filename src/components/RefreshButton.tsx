"use client";

import { useTransition } from "react";
import { refreshData } from "@/app/actions";

export function RefreshButton({ fetchedAt }: { fetchedAt?: string }) {
  const [pending, startTransition] = useTransition();
  const time = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="flex items-center gap-3">
      {time && <span className="hidden text-xs text-muted sm:inline">Données de {time}</span>}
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
