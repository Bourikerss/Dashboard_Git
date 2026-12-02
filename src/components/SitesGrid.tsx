import Link from "next/link";
import { SitePreview } from "@/components/SitePreview";
import { displayUrl, formatDate, formatRelative } from "@/lib/format";
import type { RepoSummary } from "@/lib/github/types";

type SiteRepo = RepoSummary & { siteUrl: string };

/** Le dépôt de ce dashboard : son site est cette page, il reste accessible depuis la liste. */
const SELF_REPO = (process.env.GITHUB_REPOSITORY ?? "/Dashboard_Git").split("/")[1]?.toLowerCase() ?? "";
const isSelf = (r: RepoSummary) => r.name.toLowerCase() === SELF_REPO;

/**
 * La vitrine : les sites publiés par les dépôts, accrochés comme des cadres.
 * Le plus récemment mis à jour est en grand ; sous chaque cadre, un cartel (nom, adresse, date).
 */
export function SitesGrid({ repos, viewer, now }: { repos: RepoSummary[]; viewer: string; now: number }) {
  const sites = repos
    .filter((r): r is SiteRepo => r.siteUrl !== null && !r.isArchived && !isSelf(r))
    .sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""));

  return (
    <section aria-labelledby="sites-title" className="space-y-10">
      <div className="max-w-3xl space-y-4">
        <h1 id="sites-title" className="font-display text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.95] font-bold">
          Mes projets en ligne
        </h1>
        <p className="max-w-[60ch] text-lg text-muted">
          {sites.length === 0
            ? `Aucun des dépôts de ${viewer} ne publie encore de site.`
            : `${sites.length} site${sites.length > 1 ? "s" : ""} publié${sites.length > 1 ? "s" : ""} depuis les dépôts de ${viewer}. Clique sur un cadre pour ouvrir le site.`}
        </p>
      </div>

      {sites.length === 0 ? (
        <p className="max-w-[60ch] border-l-2 border-accent pl-4 text-sm text-muted">
          Active GitHub Pages sur un dépôt, ou renseigne son champ « Website » : le site apparaîtra ici à la prochaine
          mise à jour.
        </p>
      ) : (
        <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {sites.map((r, i) => (
            <SiteFrame key={r.id} repo={r} now={now} featured={i === 0 && sites.length > 2} />
          ))}
        </ul>
      )}
    </section>
  );
}

function SiteFrame({ repo, now, featured }: { repo: SiteRepo; now: number; featured: boolean }) {
  return (
    <li className={featured ? "md:col-span-2 lg:row-span-2" : undefined}>
      <a href={repo.siteUrl} target="_blank" rel="noreferrer noopener" className="group block focus-visible:outline-none">
        {/* Cadre + passe-partout */}
        <div className="rounded-md border border-border bg-mat p-2.5 transition-colors group-hover:border-accent group-focus-visible:border-accent group-focus-visible:ring-2 group-focus-visible:ring-accent sm:p-3.5">
          <SitePreview url={repo.siteUrl} name={repo.name} />
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <span
            className={`font-display font-bold group-hover:text-accent ${featured ? "text-3xl sm:text-4xl" : "text-2xl"}`}
          >
            {repo.name}
          </span>
          <span aria-hidden className="text-accent">
            ↗
          </span>
          <span className="sr-only">(ouvre le site dans un nouvel onglet)</span>
        </div>
        <div className="mt-0.5 truncate text-sm text-accent">{displayUrl(repo.siteUrl)}</div>
      </a>

      {/* Cartel */}
      {repo.description && (
        <p className={`mt-2 max-w-[60ch] text-muted ${featured ? "text-base" : "line-clamp-2 text-sm"}`}>
          {repo.description}
        </p>
      )}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span title={formatDate(repo.pushedAt)}>Mis à jour {formatRelative(repo.pushedAt, now)}</span>
        <Link
          href={`/repo/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`}
          className="underline decoration-border underline-offset-4 hover:text-text hover:decoration-text"
        >
          Voir le dépôt
        </Link>
      </p>
    </li>
  );
}
