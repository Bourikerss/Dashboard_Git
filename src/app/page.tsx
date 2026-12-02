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
    <section className={`min-w-0 rounded-md border border-border bg-surface p-5 ${className}`}>
      <h2 className="font-display mb-4 text-lg font-semibold">{title}</h2>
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
    <main className="space-y-20">
      <SitesGrid repos={data.repos} viewer={data.viewer} now={now} />

      <section aria-labelledby="repos-title" className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="repos-title" className="font-display text-4xl font-bold">
              Tous les dépôts
            </h2>
            <p className="text-muted">
              {IS_STATIC_SITE ? "Dépôts publics de " : "Dépôts de "}
              {data.viewer} et de ses organisations.
            </p>
          </div>
          <RefreshButton fetchedAt={data.fetchedAt} />
        </div>

        <KpiGrid kpis={kpis} />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Panel title="Langages">
            <p className="-mt-3 mb-3 text-xs text-muted">Part du code en octets, forks exclus.</p>
            <LanguageChart languages={languages} />
          </Panel>
          <Panel title="Activité sur 12 mois">
            {data.contributions ? (
              <ContributionHeatmap calendar={data.contributions} />
            ) : (
              <p className="py-10 text-center text-sm text-muted">Activité indisponible.</p>
            )}
          </Panel>
        </div>

        <Suspense fallback={<div className="h-64 animate-pulse rounded-md bg-surface-2" />}>
          <RepoExplorer repos={data.repos} viewer={data.viewer} now={now} />
        </Suspense>
      </section>

      <Footer />
    </main>
  );
}
