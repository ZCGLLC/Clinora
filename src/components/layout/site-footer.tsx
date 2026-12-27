import Link from "@/components/ui/link";
import { ClinovaLogo } from "@/components/brand/logo";
import { brand } from "@/lib/brand";
import { BUILD_ID } from "@/lib/build-id";

const columns = [
  {
    title: "Marketplace",
    links: [
      { href: "/clinics", label: "Find Clinics" },
      { href: "/professionals", label: "Find Professionals" },
      { href: "/opportunities", label: "Find Opportunities" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/how-it-works", label: "How It Works" },
      { href: "/for-clinics", label: "For Clinics" },
      { href: "/for-practitioners", label: "For Practitioners" },
      { href: "/earnings-calculator", label: "Earnings Calculator" },
      { href: "/trust", label: "Trust & Verification" },
      { href: "/get-started?role=clinic", label: "List Your Clinic" },
      { href: "/login", label: "Explore demo" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: brand.urls.privacy, label: "Privacy" },
      { href: brand.urls.terms, label: "Terms" },
      { href: brand.urls.cookies, label: "Cookies" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E5EAE9] bg-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.2fr_2fr]">
        <div>
          <ClinovaLogo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#64748B]">
            {brand.description}
          </p>
          <p className="mt-4 text-sm text-[#64748B]">
            {brand.contact.email}
            <br />
            {brand.contact.address}
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <h4 className="text-sm font-semibold text-[#102A36]">
                {column.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#64748B] transition hover:text-[#087F78]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-[#E5EAE9]">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
          </p>
          <p>Built for healthcare professionals in Pakistan. Currency: PKR. Build {BUILD_ID}.</p>
        </div>
      </div>
    </footer>
  );
}
