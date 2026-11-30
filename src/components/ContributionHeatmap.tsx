"use client";

import { useRef, useState } from "react";
import { formatNumber } from "@/lib/format";
import type { ContributionCalendar, ContributionDay } from "@/lib/github/types";

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 28; // place pour les libellés de jours
const TOP = 16; // place pour les mois

const DAY_LABELS: Array<[number, string]> = [
  [1, "lun"],
  [3, "mer"],
  [5, "ven"],
];

const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Niveau 0–4 relatif au maximum (rampe séquentielle mono-teinte). */
function level(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4)));
}

interface Hover {
  day: ContributionDay;
  x: number;
  y: number;
}

export function ContributionHeatmap({ calendar }: { calendar: ContributionCalendar }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const max = calendar.weeks.flat().reduce((m, d) => Math.max(m, d.count), 0);
  const width = LEFT + calendar.weeks.length * STEP;
  const height = TOP + 7 * STEP;

  // Libellé de mois au début de chaque mois (première semaine qui le contient).
  const months: Array<{ x: number; label: string }> = [];
  let lastMonth = -1;
  calendar.weeks.forEach((week, i) => {
    const first = week[0];
    if (!first) return;
    const m = new Date(`${first.date}T00:00:00Z`).getUTCMonth();
    if (m !== lastMonth) {
      const prev = months.at(-1);
      if (!prev || LEFT + i * STEP - prev.x > 2 * STEP) {
        months.push({ x: LEFT + i * STEP, label: monthFmt.format(new Date(`${first.date}T00:00:00Z`)) });
      }
      lastMonth = m;
    }
  });

  return (
    <div>
      <div ref={containerRef} className="relative pb-1">
        {/* Le SVG se met à l'échelle de la largeur disponible (jamais plus grand que nature). */}
        <svg
          width="100%"
          viewBox={`0 0 ${width} ${height}`}
          style={{ maxWidth: width }}
          role="img"
          aria-label={`${formatNumber(calendar.total)} contributions sur les 12 derniers mois`}
          onMouseLeave={() => setHover(null)}
          className="block"
        >
          {months.map((m) => (
            <text key={`${m.x}`} x={m.x} y={10} fontSize={10} fill="var(--muted)">
              {m.label}
            </text>
          ))}
          {DAY_LABELS.map(([d, label]) => (
            <text key={d} x={0} y={TOP + d * STEP + CELL - 2} fontSize={10} fill="var(--muted)">
              {label}
            </text>
          ))}
          {calendar.weeks.map((week, wi) =>
            week.map((day) => {
              const x = LEFT + wi * STEP;
              const y = TOP + day.weekday * STEP;
              const isHover = hover?.day.date === day.date;
              return (
                <rect
                  key={day.date}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={2}
                  fill={`var(--heat-${level(day.count, max)})`}
                  stroke={isHover ? "var(--text)" : "none"}
                  strokeWidth={isHover ? 1.5 : 0}
                  onMouseEnter={(e) => {
                    const box = containerRef.current?.getBoundingClientRect();
                    const cell = e.currentTarget.getBoundingClientRect();
                    if (!box) return;
                    setHover({ day, x: cell.left - box.left + cell.width / 2, y: cell.top - box.top });
                  }}
                />
              );
            }),
          )}
        </svg>
        {hover && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap shadow-lg"
            style={{ left: hover.x, top: hover.y - 4 }}
          >
            <span className="font-medium text-text">
              {formatNumber(hover.day.count)} contribution{hover.day.count > 1 ? "s" : ""}
            </span>
            <span className="text-muted"> · {dayFmt.format(new Date(`${hover.day.date}T00:00:00Z`))}</span>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {formatNumber(calendar.total)} contributions sur 12 mois
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          Moins
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="inline-block size-[11px] rounded-[2px]" style={{ background: `var(--heat-${l})` }} />
          ))}
          Plus
        </span>
      </div>
    </div>
  );
}
