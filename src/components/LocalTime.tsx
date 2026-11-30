"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Date/heure dans le fuseau du visiteur. Le HTML généré au build (souvent en UTC, ex. GitHub
 * Actions) affiche l'heure UTC explicitement, puis le navigateur bascule en heure locale :
 * pas d'écart d'hydratation, pas d'heure fausse.
 */
export function LocalTime({ iso, withDate = false }: { iso: string; withDate?: boolean }) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const opts: Intl.DateTimeFormatOptions = withDate
    ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
    : { hour: "2-digit", minute: "2-digit" };
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time dateTime={iso}>
      {mounted
        ? date.toLocaleString("fr-FR", opts)
        : `${date.toLocaleString("fr-FR", { ...opts, timeZone: "UTC" })} UTC`}
    </time>
  );
}
