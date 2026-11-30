"use client";

import { Bar, BarChart, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { formatBytes, formatPercent } from "@/lib/format";
import type { LanguageShare } from "@/lib/github/types";

interface Row {
  name: string;
  bytes: number;
  share: number;
}

function LanguageTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <div className="font-medium text-text">{row.name}</div>
      <div className="text-muted">
        {formatPercent(row.share)} · {formatBytes(row.bytes)}
      </div>
    </div>
  );
}

/** Une seule série (octets par langage) → une seule teinte ; le nom est porté par l'axe. */
export function LanguageChart({ languages }: { languages: LanguageShare[] }) {
  const total = languages.reduce((s, l) => s + l.bytes, 0);
  if (total === 0) {
    return <p className="py-10 text-center text-sm text-muted">Aucun code détecté.</p>;
  }
  const rows: Row[] = languages.map((l) => ({ name: l.name, bytes: l.bytes, share: l.bytes / total }));
  const height = rows.length * 30 + 16;

  return (
    <div>
      <BarChart
        responsive
        data={rows}
        layout="vertical"
        style={{ width: "100%", height }}
        margin={{ top: 4, right: 48, bottom: 4, left: 0 }}
        barCategoryGap={6}
        accessibilityLayer
      >
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis
          type="category"
          dataKey="name"
          width={96}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--muted)", fontSize: 12 }}
        />
        <Tooltip content={LanguageTooltip} cursor={{ fill: "var(--surface-2)" }} isAnimationActive={false} />
        <Bar
          dataKey="bytes"
          fill="var(--accent)"
          radius={[0, 4, 4, 0]}
          maxBarSize={18}
          isAnimationActive={false}
          label={{
            position: "right",
            fill: "var(--muted)",
            fontSize: 11,
            formatter: (v: unknown) => (typeof v === "number" ? formatPercent(v / total) : ""),
          }}
        />
      </BarChart>
      <table className="sr-only">
        <caption>Répartition des langages (octets)</caption>
        <thead>
          <tr>
            <th>Langage</th>
            <th>Part</th>
            <th>Octets</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>{formatPercent(r.share)}</td>
              <td>{r.bytes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
