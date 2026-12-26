export function AdvancedFilters({ children }: { children: React.ReactNode }) {
  return (
    <details className="rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-4 md:col-span-3 xl:col-span-4">
      <summary className="cursor-pointer text-sm font-medium text-[#102A36]">Advanced Filters</summary>
      <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-4">{children}</div>
    </details>
  );
}
