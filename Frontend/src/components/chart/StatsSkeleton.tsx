import { Card } from '@/components/ui/Card';

function SkeletonCard() {
  return (
    <Card className="relative min-h-28 animate-pulse overflow-hidden p-3">
      <div className="bg-line/60 absolute inset-y-0 left-0 w-1" />
      <div className="flex items-center gap-2">
        <div className="bg-line/60 h-8 w-8 shrink-0 rounded-sm sm:h-8.5 sm:w-8.5" />
        <div className="bg-line/60 h-3 w-20 rounded" />
      </div>
      <div className="bg-line/70 mt-2 h-6 w-20 rounded sm:h-7" />
      <div className="bg-line/40 mt-2 h-2.5 w-24 rounded" />
    </Card>
  );
}

function SkeletonChart() {
  return (
    <Card className="animate-pulse p-4">
      <div className="bg-line/60 h-4 w-44 rounded" />
      <div className="bg-line/40 mt-2 h-2.5 w-56 rounded" />
      <div className="border-line/60 mt-4 flex h-64 items-end gap-4 border-b px-2 pb-2">
        {[35, 55, 45, 70, 50].map((height, index) => (
          <div
            key={index}
            className="bg-line/50 flex-1 rounded-t"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </Card>
  );
}

export function StatsSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Đang tải thống kê…</span>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SkeletonChart />
        <SkeletonChart />
        <SkeletonChart />
        <SkeletonChart />
      </div>
    </div>
  );
}
