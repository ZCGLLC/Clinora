import Link from "@/components/ui/link";

export function Breadcrumbs({
  items,
}: {
  items: Array<{ href?: string; label: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[#64748B]">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link href="/" className="hover:text-[#087F78]">
            Home
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link href={item.href} className="hover:text-[#087F78]">
                {item.label}
              </Link>
            ) : (
              <span className="text-[#102A36]">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
