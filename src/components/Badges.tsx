import { displayUrl } from "@/lib/format";
import type { CiStatus, Visibility } from "@/lib/github/types";

const base = "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap";

const CI: Record<CiStatus, { label: string; icon: string; cls: string }> = {
  success: { label: "CI OK", icon: "✓", cls: "border-success/40 text-success" },
  failure: { label: "CI échec", icon: "✕", cls: "border-danger/40 text-danger" },
  pending: { label: "CI en cours", icon: "●", cls: "border-warning/40 text-warning" },
  none: { label: "Pas de CI", icon: "–", cls: "border-border text-muted" },
};

/** Statut CI : icône + libellé (jamais la couleur seule). */
export function CiBadge({ status }: { status: CiStatus }) {
  const s = CI[status];
  return (
    <span className={`${base} ${s.cls}`} title={`Statut CI de la branche par défaut : ${s.label}`}>
      <span aria-hidden>{s.icon}</span>
      {s.label}
    </span>
  );
}

const VIS: Record<Visibility, string> = { public: "Public", private: "Privé", internal: "Interne" };

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return (
    <span className={`${base} border-border ${visibility === "public" ? "text-muted" : "text-text"}`}>
      {visibility !== "public" && <span aria-hidden>🔒</span>}
      {VIS[visibility]}
    </span>
  );
}

export function DormantBadge({ empty = false }: { empty?: boolean }) {
  return (
    <span
      className={`${base} border-warning/40 text-warning`}
      title={empty ? "Dépôt vide : aucun push" : "Aucun push depuis plus de 6 mois"}
    >
      <span aria-hidden>☾</span>
      {empty ? "Vide" : "Dormant"}
    </span>
  );
}

export function TagBadge({ children }: { children: React.ReactNode }) {
  return <span className={`${base} border-border text-muted`}>{children}</span>;
}

export function TopicChip({ name }: { name: string }) {
  return (
    <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent whitespace-nowrap">{name}</span>
  );
}

export function LanguageDot({ name, color }: { name: string; color: string | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden
        className="inline-block size-2.5 rounded-full border border-border"
        style={{ backgroundColor: color ?? "var(--muted)" }}
      />
      {name}
    </span>
  );
}

/** Lien principal vers le site publié par le dépôt. */
export function SiteLink({ url, size = "sm" }: { url: string; size?: "sm" | "md" }) {
  const cls = size === "md" ? "h-9 px-3.5 text-sm" : "h-7 px-2.5 text-xs";
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      title={displayUrl(url)}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent font-medium whitespace-nowrap text-white hover:opacity-90 dark:text-black ${cls}`}
    >
      <span aria-hidden>🌐</span>
      Voir le site
      <span aria-hidden>↗</span>
    </a>
  );
}
