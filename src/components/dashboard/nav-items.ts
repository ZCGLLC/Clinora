import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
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

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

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
  { href: "/dashboard/practitioner/payments", label: "Payments", icon: Briefcase },
  { href: "/dashboard/practitioner/verification", label: "Verification Center", icon: FileCheck2 },
  { href: "/dashboard/practitioner/saved", label: "Saved Clinics", icon: Building2 },
  { href: "/dashboard/practitioner/earnings", label: "Earnings", icon: Briefcase },
  { href: "/dashboard/practitioner/reviews", label: "Reviews & Reputation", icon: Star },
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
  { href: "/dashboard/clinic/payments", label: "Payments", icon: Briefcase },
  { href: "/dashboard/clinic/saved", label: "Saved Practitioners", icon: Users },
  { href: "/dashboard/clinic/reviews", label: "Reviews & Reputation", icon: Star },
  { href: "/dashboard/clinic/analytics", label: "Analytics", icon: LayoutDashboard },
  { href: "/dashboard/clinic/verification", label: "Verification Center", icon: FileCheck2 },
  { href: "/dashboard/clinic/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/clinic/settings", label: "Settings", icon: Settings },
];

export const adminNav: NavItem[] = [
  { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin/practitioners", label: "Practitioners", icon: UserRound },
  { href: "/dashboard/admin/clinics", label: "Clinics", icon: Building2 },
  { href: "/dashboard/admin/credentials", label: "Credentials", icon: FileCheck2 },
  { href: "/dashboard/admin/opportunities", label: "Opportunities", icon: Briefcase },
  { href: "/dashboard/admin/complaints", label: "Complaints", icon: Inbox },
  { href: "/dashboard/admin/payments", label: "Payments And Disputes", icon: Briefcase },
  { href: "/dashboard/admin/reviews", label: "Review Moderation", icon: Star },
  { href: "/dashboard/admin/activity", label: "Platform Activity", icon: ClipboardList },
  { href: "/dashboard/admin/audit", label: "Audit Logs", icon: FileCheck2 },
  { href: "/dashboard/admin/settings", label: "Settings", icon: Settings },
];
