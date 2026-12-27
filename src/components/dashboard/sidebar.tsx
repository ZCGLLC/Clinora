"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { ClinovaLogo } from "@/components/brand/logo";
import { adminNav, clinicNav, practitionerNav } from "@/components/dashboard/nav-items";
import { cn } from "@/lib/utils";

const iconsByHref = new Map(
  [...practitionerNav, ...clinicNav, ...adminNav].map((item) => [item.href, item.icon]),
);

export function DashboardSidebar({
  title,
  items,
}: {
  title: string;
  items: Array<{ href: string; label: string }>;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen flex-col border-r border-[#E5EAE9] bg-white transition-all md:flex",
        collapsed ? "w-[76px]" : "w-64",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E5EAE9] px-4 py-4">
        <ClinovaLogo compact={collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="rounded-lg border border-[#E5EAE9] p-1.5 text-[#64748B] hover:bg-[#FAFBFA]"
          aria-label="Toggle sidebar"
        >
          <ChevronLeft className={cn("h-4 w-4 transition", collapsed && "rotate-180")} />
        </button>
      </div>
      {!collapsed ? <p className="px-4 pt-4 text-xs font-semibold uppercase tracking-wide text-[#64748B]">{title}</p> : null}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = iconsByHref.get(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-[#DDF3EE] text-[#087F78]" : "text-[#64748B] hover:bg-[#FAFBFA] hover:text-[#102A36]",
              )}
              title={item.label}
            >
              {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
              {!collapsed ? <span>{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
