export default function AdminDashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton-shimmer h-8 w-56 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-80 max-w-full rounded" />
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[var(--border)] bg-card p-4"
          >
            <div className="skeleton-shimmer h-9 w-9 rounded-xl" />
            <div className="skeleton-shimmer mt-3 h-8 w-14 rounded" />
            <div className="skeleton-shimmer mt-1.5 h-3.5 w-24 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-64 rounded-2xl border border-[var(--border)] bg-card p-5"
          >
            <div className="skeleton-shimmer h-6 w-40 rounded" />
            <div className="mt-4 space-y-3">
              <div className="skeleton-shimmer h-12 w-full rounded-xl" />
              <div className="skeleton-shimmer h-12 w-full rounded-xl" />
              <div className="skeleton-shimmer h-12 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
