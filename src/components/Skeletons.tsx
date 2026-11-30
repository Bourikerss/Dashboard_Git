function Block({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-surface-2 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="space-y-6">
      <div className="flex items-center justify-between">
        <Block className="h-7 w-48" />
        <Block className="h-9 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Block key={i} className="h-[92px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Block className="h-64 rounded-xl" />
        <Block className="h-64 rounded-xl" />
      </div>
      <Block className="h-9 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Block key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="space-y-6">
      <Block className="h-4 w-24" />
      <Block className="h-8 w-80" />
      <Block className="h-4 w-2/3" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Block className="h-[480px] rounded-xl" />
        <div className="space-y-4">
          <Block className="h-40 rounded-xl" />
          <Block className="h-56 rounded-xl" />
          <Block className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
