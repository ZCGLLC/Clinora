"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { ClinoraLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/clinics", label: "Find Clinics" },
  { href: "/professionals", label: "Find Professionals" },
  { href: "/opportunities", label: "Find Opportunities" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/for-clinics", label: "For Clinics" },
  { href: "/for-practitioners", label: "For Practitioners" },
];

export function SiteHeader({
  signedIn,
  dashboardHref,
}: {
  signedIn?: boolean;
  dashboardHref?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5EAE9]/80 bg-[#FAFBFA]/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <ClinoraLogo />

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium text-[#64748B] transition hover:bg-white hover:text-[#102A36]",
                pathname === item.href && "bg-white text-[#102A36] shadow-sm",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <Button asChild variant="dark">
              <Link href={dashboardHref || "/dashboard"}>Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild>
                <Link href="/get-started">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAE9] bg-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-[#E5EAE9] bg-white lg:hidden">
          <div className="container-page flex flex-col gap-1 py-4">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#142D36] hover:bg-[#F3F6F5]"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#E5EAE9] pt-3">
              {signedIn ? (
                <Button asChild variant="dark">
                  <Link href={dashboardHref || "/dashboard"}>Dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline">
                    <Link href="/login">Log In</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/get-started">Get Started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
