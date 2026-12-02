"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CiBadge, DormantBadge, LanguageDot, SiteLink, TagBadge, TopicChip, VisibilityBadge } from "@/components/Badges";
import {
  applyFilters,
  filterOptions,
  NO_LANGUAGE,
  parseFilters,
  serializeFilters,
  type FilterState,
  type SortKey,
} from "@/lib/filters";
import { formatDate, formatNumber, formatRelative } from "@/lib/format";
import type { RepoSummary } from "@/lib/github/types";
import { isDormant } from "@/lib/stats";

const SORT_LABELS: Record<SortKey, string> = {
  pushed: "Dernier push",
  stars: "Étoiles",
  name: "Nom",
  issues: "Issues ouvertes",
};

const control =
  "h-9 rounded border border-border bg-surface px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

interface Props {
  repos: RepoSummary[];
  viewer: string;
  /** Instant de référence calculé côté serveur (dates relatives identiques SSR/client). */
  now: number;
}

export function RepoExplorer({ repos, viewer, now }: Props) {
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const [query, setQuery] = useState(filters.q);

  /** Met à jour l'URL sans requête serveur (history natif, synchronisé avec useSearchParams). */
  const update = (patch: Partial<FilterState>) => {
    const qs = serializeFilters({ ...filters, ...patch });
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  // Recherche texte : petit délai pour ne pas réécrire l'URL à chaque frappe.
  useEffect(() => {
    if (query === filters.q) return;
    const id = setTimeout(() => {
      const qs = serializeFilters({ ...filters, q: query });
      window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    }, 250);
    return () => clearTimeout(id);
  }, [query, filters]);

  const options = useMemo(() => filterOptions(repos), [repos]);
  const visible = useMemo(() => applyFilters(repos, { ...filters, q: query }), [repos, filters, query]);
  const hidden = {
    forks: filters.forks ? 0 : repos.filter((r) => r.isFork).length,
    archived: filters.archived ? 0 : repos.filter((r) => r.isArchived).length,
  };
  const hasActiveFilter = serializeFilters({ ...filters, q: query, sort: "pushed", view: "table" }) !== "";

  return (
    <section aria-labelledby="repos-list-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="repos-list-title" className="font-display text-2xl font-bold">
            Liste
          </h3>
          <p className="text-sm text-muted">
            {formatNumber(visible.length)} affiché{visible.length > 1 ? "s" : ""} sur {formatNumber(repos.length)}
            {hidden.forks + hidden.archived > 0 &&
              ` · masqués : ${[
                hidden.forks ? `${hidden.forks} fork${hidden.forks > 1 ? "s" : ""}` : "",
                hidden.archived ? `${hidden.archived} archivé${hidden.archived > 1 ? "s" : ""}` : "",
              ]
                .filter(Boolean)
                .join(", ")}`}
          </p>
        </div>
        <div role="radiogroup" aria-label="Affichage" className="flex rounded border border-border bg-surface p-0.5 text-sm">
          {(["table", "cards"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={filters.view === v}
              onClick={() => update({ view: v })}
              className={`rounded-md px-3 py-1 ${filters.view === v ? "bg-surface-2 font-medium" : "text-muted hover:text-text"}`}
            >
              {v === "table" ? "Tableau" : "Cartes"}
            </button>
          ))}
        </div>
      </div>

      {/* Barre de filtres : une seule rangée qui se replie */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher nom, description, topic…"
          aria-label="Recherche"
          className={`${control} w-full sm:w-64`}
        />
        <select
          aria-label="Visibilité"
          className={control}
          value={filters.vis}
          onChange={(e) => update({ vis: e.target.value as FilterState["vis"] })}
        >
          <option value="all">Toutes visibilités</option>
          <option value="public">Publics</option>
          <option value="private">Privés</option>
        </select>
        <select aria-label="Langage" className={control} value={filters.lang} onChange={(e) => update({ lang: e.target.value })}>
          <option value="">Tous langages</option>
          {options.languages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
          {options.hasUntyped && <option value={NO_LANGUAGE}>Sans langage</option>}
        </select>
        <select aria-label="Propriétaire" className={control} value={filters.owner} onChange={(e) => update({ owner: e.target.value })}>
          <option value="">Tous propriétaires</option>
          {options.owners.map((o) => (
            <option key={o} value={o}>
              {o === viewer ? `${o} (moi)` : o}
            </option>
          ))}
        </select>
        <select
          aria-label="Tri"
          className={control}
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value as SortKey })}
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
            <option key={k} value={k}>
              Tri : {SORT_LABELS[k]}
            </option>
          ))}
        </select>
        <label className="inline-flex h-9 items-center gap-2 rounded border border-border bg-surface px-3 text-sm">
          <input type="checkbox" checked={filters.forks} onChange={(e) => update({ forks: e.target.checked })} />
          Forks
        </label>
        <label className="inline-flex h-9 items-center gap-2 rounded border border-border bg-surface px-3 text-sm">
          <input type="checkbox" checked={filters.archived} onChange={(e) => update({ archived: e.target.checked })} />
          Archivés
        </label>
        <label className="inline-flex h-9 items-center gap-2 rounded border border-border bg-surface px-3 text-sm">
          <input type="checkbox" checked={filters.site} onChange={(e) => update({ site: e.target.checked })} />
          Avec un site
        </label>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              update({ q: "", vis: "all", lang: "", owner: "", forks: false, archived: false, site: false });
            }}
            className="h-9 px-2 text-sm text-accent hover:underline"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {repos.length === 0 ? (
        <EmptyList title="Aucun dépôt" text="Ce compte ne possède encore aucun dépôt accessible avec ce token." />
      ) : visible.length === 0 ? (
        <EmptyList title="Aucun résultat" text="Aucun dépôt ne correspond à ces filtres." />
      ) : filters.view === "cards" ? (
        <RepoCards repos={visible} now={now} />
      ) : (
        <RepoTable repos={visible} now={now} />
      )}
    </section>
  );
}

function EmptyList({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

function detailHref(r: RepoSummary): string {
  return `/repo/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`;
}

function StatusBadges({ repo, now }: { repo: RepoSummary; now: number }) {
  return (
    <>
      {repo.isArchived && <TagBadge>Archivé</TagBadge>}
      {repo.isFork && <TagBadge>Fork</TagBadge>}
      {isDormant(repo.pushedAt, now) && <DormantBadge empty={repo.pushedAt === null} />}
    </>
  );
}

function RepoTable({ repos, now }: { repos: RepoSummary[]; now: number }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface">
      <table className="w-full min-w-[1080px] text-sm">
        <thead className="border-b border-border text-left text-xs text-muted">
          <tr>
            <th className="px-4 py-2.5 font-medium">Dépôt</th>
            <th className="px-3 py-2.5 font-medium">Site</th>
            <th className="px-3 py-2.5 font-medium">Langage</th>
            <th className="px-3 py-2.5 text-right font-medium">Étoiles</th>
            <th className="px-3 py-2.5 text-right font-medium">Forks</th>
            <th className="px-3 py-2.5 text-right font-medium">Issues</th>
            <th className="px-3 py-2.5 text-right font-medium">PR</th>
            <th className="px-3 py-2.5 font-medium">Dernier push</th>
            <th className="px-4 py-2.5 font-medium">CI</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {repos.map((r) => (
            <tr key={r.id} className="align-top hover:bg-surface-2/60">
              <td className="max-w-md px-4 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={detailHref(r)} className="font-medium text-accent hover:underline">
                    {r.nameWithOwner}
                  </Link>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-xs text-muted hover:text-text"
                    aria-label={`Ouvrir ${r.nameWithOwner} sur GitHub`}
                    title="Ouvrir sur GitHub"
                  >
                    ↗
                  </a>
                  <VisibilityBadge visibility={r.visibility} />
                  <StatusBadges repo={r} now={now} />
                </div>
                {r.description && <p className="mt-1 line-clamp-2 text-muted">{r.description}</p>}
                {r.topics.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {r.topics.map((t) => (
                      <TopicChip key={t} name={t} />
                    ))}
                  </div>
                )}
              </td>
              <td className="px-3 py-3">
                {r.siteUrl ? <SiteLink url={r.siteUrl} /> : <span className="text-muted">—</span>}
              </td>
              <td className="px-3 py-3">
                {r.primaryLanguage ? <LanguageDot name={r.primaryLanguage.name} color={r.primaryLanguage.color} /> : <span className="text-muted">—</span>}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.stars)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.forks)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.openIssues)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.openPullRequests)}</td>
              <td className="px-3 py-3 whitespace-nowrap" title={formatDate(r.pushedAt)}>
                {formatRelative(r.pushedAt, now)}
              </td>
              <td className="px-4 py-3">
                <CiBadge status={r.ci} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RepoCards({ repos, now }: { repos: RepoSummary[]; now: number }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {repos.map((r) => (
        <li key={r.id} className="flex flex-col rounded-md border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-2">
            <Link href={detailHref(r)} className="min-w-0 truncate font-medium text-accent hover:underline">
              {r.nameWithOwner}
            </Link>
            <VisibilityBadge visibility={r.visibility} />
          </div>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">{r.description ?? "Pas de description"}</p>
          {r.topics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {r.topics.slice(0, 5).map((t) => (
                <TopicChip key={t} name={t} />
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {r.siteUrl && <SiteLink url={r.siteUrl} />}
            <CiBadge status={r.ci} />
            <StatusBadges repo={r} now={now} />
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-xs text-muted">
            {r.primaryLanguage && <LanguageDot name={r.primaryLanguage.name} color={r.primaryLanguage.color} />}
            <span title="Étoiles">★ {formatNumber(r.stars)}</span>
            <span title="Forks">⑂ {formatNumber(r.forks)}</span>
            <span title="Issues ouvertes">◎ {formatNumber(r.openIssues)}</span>
            <span title="PR ouvertes">⇄ {formatNumber(r.openPullRequests)}</span>
            <span title={formatDate(r.pushedAt)}>{formatRelative(r.pushedAt, now)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
