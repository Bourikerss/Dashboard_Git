"use client";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const message = error instanceof Error ? error.message : "Erreur inattendue.";
  return (
    <div role="alert" className="rounded-xl border border-danger/40 bg-surface p-6">
      <p className="font-semibold text-danger">
        <span aria-hidden>⚠ </span>Une erreur est survenue
      </p>
      <p className="mt-2 text-sm">{message}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm font-medium hover:bg-surface"
      >
        Réessayer
      </button>
    </div>
  );
}
