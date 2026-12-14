export default function Loading() {
  return (
    <div className="container-gs py-8 animate-pulse">
      <div className="grid md:grid-cols-2 gap-10">
        <div className="aspect-square bg-[var(--paper)] rounded-xl" />
        <div className="flex flex-col gap-4">
          <div className="h-4 w-24 bg-[var(--paper)] rounded" />
          <div className="h-8 w-3/4 bg-[var(--paper)] rounded" />
          <div className="h-6 w-32 bg-[var(--paper)] rounded" />
          <div className="h-10 w-40 bg-[var(--paper)] rounded" />
          <div className="h-12 w-full bg-[var(--paper)] rounded-full mt-4" />
        </div>
      </div>
    </div>
  );
}
