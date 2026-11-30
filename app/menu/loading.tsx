export default function CustomerMenuLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header skeleton */}
      <div className="border-b border-[var(--border)] bg-secondary/40 px-4 pt-8 pb-7">
        <div className="mx-auto flex max-w-5xl flex-col items-center">
          <div className="skeleton-shimmer h-20 w-20 rounded-2xl" />
          <div className="skeleton-shimmer mt-4 h-6 w-48 rounded-full" />
          <div className="skeleton-shimmer mt-3 h-9 w-64 rounded-xl" />
          <div className="skeleton-shimmer mt-2.5 h-4 w-80 max-w-full rounded-lg" />
        </div>
      </div>

      {/* Category tabs skeleton */}
      <div className="border-b border-[var(--border)] bg-background px-4 py-3">
        <div className="mx-auto max-w-5xl space-y-2.5">
          <div className="flex gap-2">
            <div className="skeleton-shimmer h-10 flex-1 rounded-full" />
            <div className="skeleton-shimmer h-10 w-28 rounded-full" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-shimmer h-9 w-24 shrink-0 rounded-full"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Cards skeleton */}
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="skeleton-shimmer mb-5 h-8 w-44 rounded-lg" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-card"
            >
              <div className="skeleton-shimmer aspect-[16/10] w-full" />
              <div className="space-y-3 p-5">
                <div className="skeleton-shimmer h-4 w-16 rounded" />
                <div className="skeleton-shimmer h-6 w-3/4 rounded" />
                <div className="skeleton-shimmer h-4 w-full rounded" />
                <div className="flex items-center justify-between pt-2">
                  <div className="skeleton-shimmer h-6 w-16 rounded" />
                  <div className="skeleton-shimmer h-6 w-20 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
