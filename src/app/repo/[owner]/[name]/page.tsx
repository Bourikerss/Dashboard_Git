import Link from "next/link";
import { notFound } from "next/navigation";
import { CiBadge, DormantBadge, SiteLink, TagBadge, TopicChip, VisibilityBadge } from "@/components/Badges";
import { ErrorPanel } from "@/components/ErrorPanel";
import { Footer } from "@/components/Footer";
import { LanguageChart } from "@/components/LanguageChart";
import { Markdown } from "@/components/Markdown";
import { RefreshButton } from "@/components/RefreshButton";
import { SitePreview } from "@/components/SitePreview";
import { displayUrl, formatDate, formatNumber, formatRelative } from "@/lib/format";
import { getDashboardData, getRepoDetail } from "@/lib/github/api";
import { GitHubError } from "@/lib/github/errors";
import { requireAuth } from "@/lib/require-auth";
import { IS_STATIC_SITE } from "@/lib/site-mode";
import type { IssueInfo, RepoDetail } from "@/lib/github/types";
import { isDormant } from "@/lib/stats";

/**
 * Site statique : une page par dépôt public, générée au build.
 * Mode serveur : pas de génération au build, rendu à la demande (données en direct).
 */
export const generateStaticParams = IS_STATIC_SITE
  ? async (): Promise<Array<{ owner: string; name: string }>> => {
      const { repos } = await getDashboardData();
      return repos.map((r) => ({ owner: r.owner, name: r.name }));
    }
  : undefined;

export async function generateMetadata({ params }: PageProps<"/repo/[owner]/[name]">) {
  const { owner, name } = await params;
  return { title: `${decodeURIComponent(owner)}/${decodeURIComponent(name)} · Mes projets` };
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-md border border-border bg-surface p-5">
      <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold">
        {title}
        {count !== undefined && (
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted tabular-nums">
            {formatNumber(count)}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function IssueList({ items, now, emptyText }: { items: IssueInfo[]; now: number; emptyText: string }) {
  if (items.length === 0) return <Empty>{emptyText}</Empty>;
  return (
    <ul className="space-y-2.5 text-sm">
      {items.map((i) => (
        <li key={i.number} className="min-w-0">
          <a href={i.url} target="_blank" rel="noreferrer noopener" className="hover:underline">
            <span className="text-muted tabular-nums">#{i.number}</span> {i.title}
          </a>
          <div className="text-xs text-muted">
            {i.isDraft && "Brouillon · "}
            {i.author ?? "inconnu"} · {formatRelative(i.createdAt, now)}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function RepoPage({ params }: PageProps<"/repo/[owner]/[name]">) {
  await requireAuth();
  const { owner: rawOwner, name: rawName } = await params;
  const owner = decodeURIComponent(rawOwner);
  const name = decodeURIComponent(rawName);

  let repo: RepoDetail;
  try {
    repo = await getRepoDetail(owner, name);
  } catch (err: unknown) {
    if (err instanceof GitHubError && !IS_STATIC_SITE) {
      if (err.kind === "not_found") notFound();
      return (
        <main className="space-y-6">
          <BackLink />
          <ErrorPanel message={err.message} kind={err.kind}>
            <RefreshButton />
          </ErrorPanel>
          <Footer />
        </main>
      );
    }
    throw err;
  }

  const now = Date.parse(repo.fetchedAt);
  const readmeDir = repo.readme ? repo.readme.path.split("/").slice(0, -1).join("/") : "";

  return (
    <main className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink />
        <RefreshButton fetchedAt={repo.fetchedAt} />
      </div>

      <header className={repo.siteUrl ? "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}>
        <div className="space-y-4">
          <div>
            <p className="text-muted">{repo.owner}</p>
            <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[1] font-bold break-all">{repo.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VisibilityBadge visibility={repo.visibility} />
            <CiBadge status={repo.ci} />
            {repo.isArchived && <TagBadge>Archivé</TagBadge>}
            {repo.isFork && <TagBadge>Fork</TagBadge>}
            {isDormant(repo.pushedAt, now) && <DormantBadge empty={repo.pushedAt === null} />}
          </div>
          {repo.description && <p className="max-w-[60ch] text-lg text-muted">{repo.description}</p>}
          {repo.siteUrl && (
            <div className="flex flex-wrap items-center gap-3">
              <SiteLink url={repo.siteUrl} size="md" />
              <span className="text-sm break-all text-muted">{displayUrl(repo.siteUrl)}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span>★ {formatNumber(repo.stars)} étoiles</span>
            <span>⑂ {formatNumber(repo.forks)} forks</span>
            <span title={formatDate(repo.pushedAt)}>Dernier push {formatRelative(repo.pushedAt, now)}</span>
            {repo.defaultBranch && <span>Branche {repo.defaultBranch}</span>}
            <a href={repo.url} target="_blank" rel="noreferrer noopener" className="text-accent underline-offset-4 hover:underline">
              Voir sur GitHub ↗
            </a>
          </div>
          {repo.topics.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {repo.topics.map((t) => (
                <TopicChip key={t} name={t} />
              ))}
            </div>
          )}
        </div>

        {repo.siteUrl && (
          <a
            href={repo.siteUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Ouvrir le site de ${repo.name} dans un nouvel onglet`}
            className="block rounded-md border border-border bg-mat p-3.5 transition-colors hover:border-accent"
          >
            <SitePreview url={repo.siteUrl} name={repo.name} />
          </a>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section title={repo.readme ? repo.readme.path : "README"}>
          {repo.readme ? (
            <Markdown
              source={repo.readme.content}
              context={{ owner: repo.owner, repo: repo.name, branch: repo.defaultBranch ?? "HEAD", dir: readmeDir }}
            />
          ) : (
            <Empty>Ce dépôt n&apos;a pas de README.</Empty>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Langages">
            <LanguageChart languages={repo.languages} />
          </Section>

          <Section title="Derniers commits">
            {repo.commits.length === 0 ? (
              <Empty>Aucun commit.</Empty>
            ) : (
              <ul className="space-y-2.5 text-sm">
                {repo.commits.map((c) => (
                  <li key={c.oid} className="min-w-0">
                    <a href={c.url} target="_blank" rel="noreferrer noopener" className="line-clamp-2 hover:underline">
                      {c.message}
                    </a>
                    <div className="text-xs text-muted">
                      <code className="font-mono">{c.shortOid}</code> · {c.author} ·{" "}
                      <span title={formatDate(c.date)}>{formatRelative(c.date, now)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Issues ouvertes" count={repo.openIssuesCount}>
            <IssueList items={repo.issues} now={now} emptyText="Aucune issue ouverte." />
          </Section>

          <Section title="Pull requests ouvertes" count={repo.openPullRequestsCount}>
            <IssueList items={repo.pullRequests} now={now} emptyText="Aucune PR ouverte." />
          </Section>

          <Section title="Dernières releases">
            {repo.releases.length === 0 ? (
              <Empty>Aucune release.</Empty>
            ) : (
              <ul className="space-y-2.5 text-sm">
                {repo.releases.map((r) => (
                  <li key={r.tag}>
                    <a href={r.url} target="_blank" rel="noreferrer noopener" className="font-medium hover:underline">
                      {r.name}
                    </a>
                    {r.isPrerelease && <span className="ml-2 text-xs text-warning">pré-release</span>}
                    <div className="text-xs text-muted">
                      {r.tag} · {formatDate(r.publishedAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <Footer />
    </main>
  );
}

function BackLink() {
  return (
    <Link href="/" className="text-sm text-muted hover:text-text">
      ← Mes projets
    </Link>
  );
}
