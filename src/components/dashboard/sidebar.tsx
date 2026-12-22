"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ClipboardList,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Star,
  UserRound,
  Users,
} from "lucide-react";
import { ClinoraLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

export function DashboardSidebar({
  title,
  items,
}: {
  title: string;
  items: NavItem[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-screen flex-col border-r border-[#E5EAE9] bg-white transition-all",
        collapsed ? "w-[76px]" : "w-64",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E5EAE9] px-4 py-4">
        <ClinoraLogo compact={collapsed} />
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
          const Icon = item.icon;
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
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export const practitionerNav: NavItem[] = [
  { href: "/dashboard/practitioner", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/practitioner/profile", label: "My Profile", icon: UserRound },
  { href: "/clinics", label: "Find Clinics", icon: Building2 },
  { href: "/opportunities", label: "Find Opportunities", icon: Briefcase },
  { href: "/dashboard/practitioner/applications", label: "My Applications", icon: ClipboardList },
  { href: "/dashboard/practitioner/bookings", label: "My Bookings", icon: Calendar },
  { href: "/dashboard/practitioner/invitations", label: "Invitations", icon: Inbox },
  { href: "/dashboard/practitioner/availability", label: "Availability", icon: Calendar },
  { href: "/dashboard/practitioner/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/practitioner/verification", label: "Verification Center", icon: FileCheck2 },
  { href: "/dashboard/practitioner/reviews", label: "Reviews", icon: Star },
  { href: "/dashboard/practitioner/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/practitioner/settings", label: "Account Settings", icon: Settings },
];

export const clinicNav: NavItem[] = [
  { href: "/dashboard/clinic", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/clinic/clinics", label: "My Clinics", icon: Building2 },
  { href: "/dashboard/clinic/listings", label: "Manage Listings", icon: ClipboardList },
  { href: "/dashboard/clinic/resources", label: "Add a Resource", icon: Briefcase },
  { href: "/dashboard/clinic/availability", label: "Manage Availability", icon: Calendar },
  { href: "/dashboard/clinic/bookings", label: "Booking Requests", icon: Inbox },
  { href: "/professionals", label: "Find Professionals", icon: Users },
  { href: "/dashboard/clinic/opportunities", label: "Post an Opportunity", icon: Briefcase },
  { href: "/dashboard/clinic/applicants", label: "View Applicants", icon: ClipboardList },
  { href: "/dashboard/clinic/assignments", label: "Upcoming Assignments", icon: Calendar },
  { href: "/dashboard/clinic/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/clinic/reviews", label: "Reviews", icon: Star },
  { href: "/dashboard/clinic/analytics", label: "Analytics", icon: LayoutDashboard },
  { href: "/dashboard/clinic/verification", label: "Verification Center", icon: FileCheck2 },
  { href: "/dashboard/clinic/settings", label: "Settings", icon: Settings },
];

export const adminNav: NavItem[] = [
  { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin/practitioners", label: "Practitioners", icon: UserRound },
  { href: "/dashboard/admin/clinics", label: "Clinics", icon: Building2 },
  { href: "/dashboard/admin/credentials", label: "Credentials", icon: FileCheck2 },
  { href: "/dashboard/admin/opportunities", label: "Opportunities", icon: Briefcase },
  { href: "/dashboard/admin/complaints", label: "Complaints", icon: Inbox },
  { href: "/dashboard/admin/activity", label: "Platform Activity", icon: ClipboardList },
  { href: "/dashboard/admin/audit", label: "Audit Logs", icon: FileCheck2 },
  { href: "/dashboard/admin/settings", label: "Settings", icon: Settings },
];
