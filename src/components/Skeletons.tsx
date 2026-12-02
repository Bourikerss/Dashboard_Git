function Block({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-surface-2 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="space-y-20">
      <div className="space-y-10">
        <div className="space-y-4">
          <Block className="h-16 w-full max-w-xl" />
          <Block className="h-5 w-full max-w-md" />
        </div>
        <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          <Block className="aspect-[16/10] rounded-md md:col-span-2 lg:row-span-2" />
          <Block className="aspect-[16/10] rounded-md" />
          <Block className="aspect-[16/10] rounded-md" />
        </div>
      </div>
      <div className="space-y-8">
        <Block className="h-10 w-64" />
        <Block className="h-28 w-full" />
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Block key={i} className="h-16 rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="space-y-6">
      <Block className="h-4 w-24" />
      <Block className="h-14 w-full max-w-md" />
      <Block className="h-5 w-2/3" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Block className="h-[480px] rounded-md" />
        <div className="space-y-4">
          <Block className="h-40 rounded-md" />
          <Block className="h-56 rounded-md" />
          <Block className="h-40 rounded-md" />
        </div>
      </div>
    </div>
  );
}
