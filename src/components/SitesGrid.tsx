import Link from "next/link";
import { displayUrl, formatRelative } from "@/lib/format";
import type { RepoSummary } from "@/lib/github/types";

/** Accès direct aux sites publiés par les dépôts (GitHub Pages, Vercel, champ « Website »…). */
export function SitesGrid({ repos, now }: { repos: RepoSummary[]; now: number }) {
  const sites = repos
    .filter((r): r is RepoSummary & { siteUrl: string } => r.siteUrl !== null && !r.isArchived)
    .sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""));

  return (
    <section aria-labelledby="sites-title" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="sites-title" className="text-lg font-semibold">
          Sites en ligne
        </h2>
        <span className="text-sm text-muted">
          {sites.length} site{sites.length > 1 ? "s" : ""}
        </span>
      </div>

      {sites.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-surface px-6 py-8 text-center text-sm text-muted">
          Aucun dépôt ne publie de site pour l&apos;instant (GitHub Pages, Vercel… ou champ « Website » du dépôt).
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((r) => (
            <li key={r.id} className="group relative flex flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={r.siteUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="min-w-0 truncate font-medium after:absolute after:inset-0 after:rounded-xl"
                >
                  <span aria-hidden className="mr-1.5">
                    🌐
                  </span>
                  {r.name}
                </a>
                <span aria-hidden className="text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-accent">{displayUrl(r.siteUrl)}</p>
              {r.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{r.description}</p>}
              <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-muted">
                <span>Mis à jour {formatRelative(r.pushedAt, now)}</span>
                {/* Au-dessus du lien « carte entière » */}
                <Link
                  href={`/repo/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`}
                  className="relative z-10 hover:text-text hover:underline"
                >
                  Détails du dépôt
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
