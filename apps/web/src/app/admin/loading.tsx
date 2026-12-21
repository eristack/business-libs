export default function AdminLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center p-8" role="status">
      <div className="h-8 w-8 animate-pulse rounded-full border-2 border-[var(--border)] border-t-[var(--brand-primary)] motion-reduce:animate-none" />
      <span className="sr-only">Loading admin…</span>
    </div>
  );
}