import Link from "@/components/ui/link";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function ClinovaLogo({
  className,
  href = "/",
  compact = false,
}: {
  className?: string;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2.5 text-[#102A36] transition-opacity hover:opacity-90",
        className,
      )}
      aria-label={`${brand.name} home`}
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#102A36] text-white shadow-sm">
        <svg
          viewBox="0 0 32 32"
          className="h-5 w-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 22V10.5C8 9.12 9.12 8 10.5 8H16.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 10V21.5C24 22.88 22.88 24 21.5 24H15.8"
            stroke="#7FD4CB"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="2.2" fill="#087F78" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[1.15rem] font-semibold tracking-[-0.03em]">
          {brand.name}
        </span>
      )}
    </Link>
  );
}
