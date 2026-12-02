import { formatNumber } from "@/lib/format";
import type { Kpis } from "@/lib/stats";

interface Tile {
  label: string;
  value: number;
  hint?: string;
}

export function KpiGrid({ kpis }: { kpis: Kpis }) {
  const visibility = [
    `${formatNumber(kpis.public)} public${kpis.public > 1 ? "s" : ""}`,
    ...(kpis.private ? [`${formatNumber(kpis.private)} privé${kpis.private > 1 ? "s" : ""}`] : []),
    ...(kpis.internal ? [`${formatNumber(kpis.internal)} interne${kpis.internal > 1 ? "s" : ""}`] : []),
  ].join(" · ");

  const tiles: Tile[] = [
    { label: "Dépôts", value: kpis.total, hint: visibility },
    { label: "Étoiles", value: kpis.stars, hint: "cumulées" },
    { label: "Issues ouvertes", value: kpis.openIssues },
    { label: "PR ouvertes", value: kpis.openPullRequests },
    { label: "Actifs", value: kpis.active, hint: "push < 30 jours" },
    { label: "Dormants", value: kpis.dormant, hint: "aucun push > 6 mois" },
  ];

  return (
    <dl
      aria-label="Indicateurs clés"
      className="grid grid-cols-2 gap-y-6 border-y border-border py-6 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-border"
    >
      {tiles.map((t) => (
        <div key={t.label} className="min-w-0 px-1 lg:px-5 lg:first:pl-0">
          <dt className="text-sm text-muted">{t.label}</dt>
          <dd className="font-display mt-1 text-4xl font-bold tabular-nums">{formatNumber(t.value)}</dd>
          {t.hint && <dd className="mt-1 truncate text-xs text-muted">{t.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
