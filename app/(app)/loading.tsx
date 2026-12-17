export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-48 rounded-control bg-surface-strong" />
      <div className="h-64 rounded-card border border-hairline bg-surface" />
    </div>
  );
}
