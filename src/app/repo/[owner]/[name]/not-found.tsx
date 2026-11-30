import Link from "next/link";

export default function RepoNotFound() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="font-medium">Dépôt introuvable</p>
      <p className="mt-1 text-sm text-muted">Il n&apos;existe pas ou n&apos;est pas accessible avec ce token.</p>
      <Link href="/" className="mt-4 inline-block text-sm text-accent hover:underline">
        ← Retour à la liste
      </Link>
    </div>
  );
}
