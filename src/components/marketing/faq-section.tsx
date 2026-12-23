"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    q: "Who can use Clinova?",
    a: "Clinova is a business-to-business platform for independent healthcare practitioners and clinic owners. This version does not create patient accounts or patient-facing medical booking.",
  },
  {
    q: "Which specialties are available at launch?",
    a: "The initial launch focuses on dentistry and dermatology in Pakistan, including aesthetic medicine within the approved scope of those specialties.",
  },
  {
    q: "How does verification work?",
    a: "Practitioners and clinics submit credentials for manual review. Final approval decisions remain with authorized human reviewers. Clinova does not automatically authenticate documents from uploaded images alone.",
  },
  {
    q: "Can one account hold both roles?",
    a: "Yes. You can register as a practitioner, a clinic owner, or both, and switch between dashboards from your account settings.",
  },
  {
    q: "Is the data on this site real?",
    a: "When demonstration mode is enabled, all listings, profiles and opportunities are clearly labeled fictional data for product exploration and are separate from production data.",
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">FAQ</p>
        <h2 className="section-heading mt-3">Common questions</h2>
      </div>
      <div className="mx-auto mt-10 max-w-3xl divide-y divide-[#E5EAE9] rounded-2xl border border-[#E5EAE9] bg-white">
        {faqs.map((item, index) => {
          const isOpen = open === index;
          return (
            <div key={item.q} className="px-5">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
              >
                <span className="font-medium text-[#102A36]">{item.q}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[#64748B] transition",
                    isOpen && "rotate-180",
                  )}
                />
              </button>
              {isOpen ? (
                <p className="pb-5 text-sm leading-relaxed text-[#64748B]">
                  {item.a}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
