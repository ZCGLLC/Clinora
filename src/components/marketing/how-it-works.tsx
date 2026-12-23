"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const practitionerSteps = [
  {
    title: "Create your profile",
    body: "Share your qualifications, procedural expertise and preferred working locations.",
  },
  {
    title: "Complete verification",
    body: "Upload professional credentials for manual review by the Clinova verification team.",
  },
  {
    title: "Discover clinics and opportunities",
    body: "Browse bookable clinical spaces and visiting assignments in Karachi, Islamabad, Lahore, Peshawar and Quetta.",
  },
  {
    title: "Start practicing",
    body: "Request bookings, apply for opportunities and manage your independent practice.",
  },
];

const clinicSteps = [
  {
    title: "Register your clinic",
    body: "Create your clinic profile with location, specialties and operating details.",
  },
  {
    title: "List your available facilities",
    body: "Add dental chairs, treatment rooms, equipment and supporting services with pricing.",
  },
  {
    title: "Find qualified professionals",
    body: "Search verified practitioners or post opportunities for temporary clinical coverage.",
  },
  {
    title: "Manage bookings",
    body: "Approve requests, coordinate assignments and track utilisation from one dashboard.",
  },
];

export function HowItWorksSection() {
  const [view, setView] = useState<"practitioner" | "clinic">("practitioner");
  const steps = view === "practitioner" ? practitionerSteps : clinicSteps;

  return (
    <section className="container-page py-20" id="how-it-works">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">How Clinova works</p>
        <h2 className="section-heading mt-3">Built for both sides of care</h2>
        <p className="prose-muted mt-4">
          A clear path from registration to verified clinical collaboration.
        </p>
      </div>

      <div className="mx-auto mt-8 flex w-fit rounded-xl bg-[#F3F6F5] p-1">
        {(
          [
            ["practitioner", "For Practitioners"],
            ["clinic", "For Clinics"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={cn(
              "rounded-lg px-4 py-2.5 text-sm font-medium transition",
              view === id
                ? "bg-white text-[#102A36] shadow-sm"
                : "text-[#64748B]",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => (
          <div
            key={step.title}
            className="rounded-2xl border border-[#E5EAE9] bg-white p-6"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DDF3EE] text-sm font-semibold text-[#087F78]">
              {index + 1}
            </div>
            <h3 className="mt-4 text-lg font-semibold text-[#102A36]">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              {step.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
