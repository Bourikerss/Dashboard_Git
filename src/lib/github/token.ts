import "server-only";

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { GitHubError } from "./errors";

const execFileAsync = promisify(execFile);

let cached: Promise<string> | null = null;

async function resolveToken(): Promise<string> {
  const fromEnv = process.env.GITHUB_TOKEN?.trim();
  if (fromEnv) return fromEnv;

  try {
    // execFile : pas de shell, aucun argument interpolé.
    const { stdout } = await execFileAsync("gh", ["auth", "token"], { timeout: 10_000 });
    const token = stdout.trim();
    if (token) return token;
  } catch {
    // On n'affiche jamais stdout/stderr : ils pourraient contenir le token.
  }

  throw new GitHubError(
    "missing_token",
    "Aucun token GitHub : renseigne GITHUB_TOKEN dans .env.local ou connecte-toi avec `gh auth login`.",
  );
}

/** Token GitHub, lu une fois puis mémorisé pour la durée du processus. */
export function getToken(): Promise<string> {
  if (!cached) {
    cached = resolveToken().catch((err: unknown) => {
      cached = null; // permettre une nouvelle tentative au prochain appel
      throw err;
    });
  }
  return cached;
}
