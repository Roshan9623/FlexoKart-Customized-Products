export default function Loading() {
  return (
    <div className="container-gs py-8 animate-pulse">
      <div className="h-8 w-48 bg-[var(--paper)] rounded mb-2" />
      <div className="h-4 w-24 bg-[var(--paper)] rounded mb-6" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="aspect-square bg-[var(--paper)] rounded-xl" />
        ))}
      </div>
    </div>
  );
}
