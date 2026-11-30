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
    <section aria-label="Indicateurs clés" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-border bg-surface p-4">
          <div className="text-xs font-medium text-muted">{t.label}</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{formatNumber(t.value)}</div>
          {t.hint && <div className="mt-0.5 truncate text-xs text-muted">{t.hint}</div>}
        </div>
      ))}
    </section>
  );
}
