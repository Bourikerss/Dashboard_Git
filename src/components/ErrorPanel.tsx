import type { GitHubErrorKind } from "@/lib/github/errors";

const HINTS: Partial<Record<GitHubErrorKind, string>> = {
  missing_token: "Copie .env.example en .env.local et renseigne GITHUB_TOKEN, ou lance `gh auth login`.",
  unauthorized: "Vérifie que le token n'a pas expiré et qu'il est bien copié dans .env.local, puis redémarre le serveur.",
  forbidden: "Le token n'a pas les permissions nécessaires (voir README : permissions en lecture seule).",
  rate_limited: "Attends la réinitialisation du quota, puis clique sur Rafraîchir.",
  network: "Vérifie ta connexion internet.",
};

export function ErrorPanel({
  title = "Impossible de charger les données GitHub",
  message,
  kind,
  children,
}: {
  title?: string;
  message: string;
  kind?: GitHubErrorKind;
  children?: React.ReactNode;
}) {
  const hint = kind ? HINTS[kind] : undefined;
  return (
    <div role="alert" className="rounded-md border border-danger/40 bg-surface p-6">
      <p className="font-semibold text-danger">
        <span aria-hidden>⚠ </span>
        {title}
      </p>
      <p className="mt-2 text-sm">{message}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
