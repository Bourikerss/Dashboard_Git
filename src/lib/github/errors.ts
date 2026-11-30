export type GitHubErrorKind =
  | "missing_token"
  | "unauthorized"
  | "forbidden"
  | "rate_limited"
  | "not_found"
  | "network"
  | "unknown";

/**
 * Erreur « propre » : message lisible, sans en-têtes, requête ni token.
 * C'est la seule forme d'erreur GitHub qui sort de la couche serveur.
 */
export class GitHubError extends Error {
  readonly kind: GitHubErrorKind;
  readonly status: number | undefined;

  constructor(kind: GitHubErrorKind, message: string, status?: number) {
    super(message);
    this.name = "GitHubError";
    this.kind = kind;
    this.status = status;
  }
}

const TOKEN_PATTERN = /\b(gh[opsur]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/g;

/** Masque toute chaîne ressemblant à un token GitHub. */
export function redact(text: string): string {
  return text.replace(TOKEN_PATTERN, "[REDACTED]");
}
