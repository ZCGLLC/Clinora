"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { ClinovaLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const primary = [
  { href: "/clinics", label: "Find Clinics" },
  { href: "/professionals", label: "Find Professionals" },
  { href: "/opportunities", label: "Find Opportunities" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/earnings-calculator", label: "Earnings Calculator" },
];

const secondary = [
  { href: "/for-clinics", label: "For Clinics" },
  { href: "/for-practitioners", label: "For Practitioners" },
  { href: "/clinics/compare", label: "Compare Clinics" },
  { href: "/trust", label: "Trust & Verification" },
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreId = useId();
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const moreActive = secondary.some((item) => pathname === item.href);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5EAE9]/80 bg-[#FAFBFA]/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <ClinovaLogo />

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Primary">
          {primary.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-medium text-[#64748B] transition hover:bg-white hover:text-[#102A36]",
                pathname === item.href && "bg-white text-[#102A36] shadow-sm",
              )}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              className={cn(
                "inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-medium text-[#64748B] hover:bg-white hover:text-[#102A36]",
                moreActive && "bg-white text-[#102A36] shadow-sm",
              )}
              aria-expanded={moreOpen}
              aria-controls={moreId}
              onClick={() => setMoreOpen((value) => !value)}
            >
              Explore
              <ChevronDown className="h-4 w-4" />
            </button>
            {moreOpen ? (
              <div
                id={moreId}
                className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E5EAE9] bg-white p-2 shadow-lg"
              >
                {secondary.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2 text-sm text-[#142D36] hover:bg-[#F3F6F5]"
                    onClick={() => setMoreOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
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
              <Button asChild variant="outline">
                <Link href="/get-started?role=clinic">List Your Clinic</Link>
              </Button>
              <Button asChild>
                <Link href="/get-started">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAE9] bg-white xl:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-[#E5EAE9] bg-white xl:hidden">
          <div className="container-page flex flex-col gap-1 py-4">
            {[...primary, ...secondary].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium text-[#142D36] hover:bg-[#F3F6F5]",
                  pathname === item.href && "bg-[#F3F6F5]",
                )}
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
                  <Button asChild variant="outline">
                    <Link href="/get-started?role=clinic">List Your Clinic</Link>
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
