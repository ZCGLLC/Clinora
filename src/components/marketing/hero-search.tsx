"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const modes = [
  { id: "clinic", label: "Find a Clinic", path: "/clinics" },
  { id: "professional", label: "Find a Professional", path: "/professionals" },
  { id: "opportunity", label: "Find an Opportunity", path: "/opportunities" },
] as const;

export function HeroSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<(typeof modes)[number]["id"]>("clinic");
  const [location, setLocation] = useState("Karachi");
  const [specialty, setSpecialty] = useState("Dentistry");
  const [service, setService] = useState("Any");
  const [date, setDate] = useState("");

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const target = modes.find((m) => m.id === mode)!;
    const params = new URLSearchParams();
    if (location) params.set("city", location);
    if (specialty) params.set("specialty", specialty);
    if (service !== "Any") params.set("service", service);
    if (date) params.set("date", date);
    router.push(`${target.path}?${params.toString()}`);
  }

  return (
    <div className="rounded-2xl border border-white/60 bg-white/95 p-3 shadow-[0_20px_60px_rgba(16,42,54,0.18)] backdrop-blur">
      <div className="mb-3 flex flex-wrap gap-1 rounded-xl bg-[#F3F6F5] p-1">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition",
              mode === item.id
                ? "bg-white text-[#102A36] shadow-sm"
                : "text-[#64748B] hover:text-[#102A36]",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={onSearch} className="grid gap-2">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            aria-label="Location"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Select
            aria-label="Specialty"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          >
            <option>Dentistry</option>
            <option>Dermatology</option>
            <option>Aesthetic Medicine</option>
          </Select>
          <Select
            aria-label="Service type"
            value={service}
            onChange={(e) => setService(e.target.value)}
          >
            <option>Any</option>
            <option>Chair rental</option>
            <option>Visiting assignment</option>
            <option>Coverage</option>
          </Select>
          <Input
            aria-label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg" className="w-full">
          <Search className="h-4 w-4" />
          Search
        </Button>
      </form>
    </div>
  );
}
