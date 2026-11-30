import { Suspense } from "react";
import { ContributionHeatmap } from "@/components/ContributionHeatmap";
import { ErrorPanel } from "@/components/ErrorPanel";
import { Footer } from "@/components/Footer";
import { KpiGrid } from "@/components/KpiGrid";
import { LanguageChart } from "@/components/LanguageChart";
import { RefreshButton } from "@/components/RefreshButton";
import { RepoExplorer } from "@/components/RepoExplorer";
import { SitesGrid } from "@/components/SitesGrid";
import { getDashboardData } from "@/lib/github/api";
import { GitHubError } from "@/lib/github/errors";
import { requireAuth } from "@/lib/require-auth";
import { IS_STATIC_SITE } from "@/lib/site-mode";
import type { DashboardData } from "@/lib/github/types";
import { aggregateLanguages, computeKpis } from "@/lib/stats";

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border border-border bg-surface p-4 ${className}`}>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function HomePage() {
  await requireAuth();
  let data: DashboardData;
  try {
    data = await getDashboardData();
  } catch (err: unknown) {
    // Site statique : une erreur doit faire échouer le build (l'ancienne version reste en ligne).
    if (err instanceof GitHubError && !IS_STATIC_SITE) {
      return (
        <main className="space-y-6">
          <div className="flex justify-end">
            <RefreshButton />
          </div>
          <ErrorPanel message={err.message} kind={err.kind} />
          <Footer />
        </main>
      );
    }
    throw err;
  }

  // Instant de référence = moment du chargement des données (déterministe, ≤ 5 min de décalage).
  const now = Date.parse(data.fetchedAt);
  const kpis = computeKpis(data.repos, now);
  const languages = aggregateLanguages(data.repos);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Vue d&apos;ensemble</h1>
          <p className="text-sm text-muted">
            {IS_STATIC_SITE ? "Dépôts publics de " : "Dépôts de "}
            <span className="font-medium text-text">{data.viewer}</span> et de ses organisations
          </p>
        </div>
        <RefreshButton fetchedAt={data.fetchedAt} />
      </div>

      <SitesGrid repos={data.repos} now={now} />

      <KpiGrid kpis={kpis} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Langages (octets de code, hors forks)">
          <LanguageChart languages={languages} />
        </Panel>
        <Panel title="Activité des 12 derniers mois">
          {data.contributions ? (
            <ContributionHeatmap calendar={data.contributions} />
          ) : (
            <p className="py-10 text-center text-sm text-muted">Activité indisponible.</p>
          )}
        </Panel>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface-2" />}>
        <RepoExplorer repos={data.repos} viewer={data.viewer} now={now} />
      </Suspense>

      <Footer />
    </main>
  );
}
