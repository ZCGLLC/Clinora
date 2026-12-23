"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelect, splitSelected } from "@/components/ui/multi-select";
import { LocationMultiSelect } from "@/components/marketplace/location-multi-select";
import { cn } from "@/lib/utils";

const modes = [
  { id: "clinic", label: "Rent a Clinic", path: "/clinics" },
  { id: "professional", label: "Find a Specialist", path: "/professionals" },
  { id: "opportunity", label: "Find Work", path: "/opportunities" },
] as const;

const STORAGE_KEY = "clinova.search";
const LEGACY_STORAGE_KEY = "clinora.search";

type SearchState = {
  mode: (typeof modes)[number]["id"];
  location: string;
  specialty: string;
  service: string;
  date: string;
};

const defaults: SearchState = {
  mode: "clinic",
  location: "",
  specialty: "",
  service: "",
  date: "",
};

export function HeroSearch() {
  const router = useRouter();
  const [state, setState] = useState<SearchState>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(LEGACY_STORAGE_KEY);
        if (raw) setState({ ...defaults, ...JSON.parse(raw) });
      } catch {
        // Ignore unreadable session storage.
      }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function update<K extends keyof SearchState>(key: K, value: SearchState[K]) {
    setState((prev) => {
      const next = { ...prev, [key]: value };
      if (ready) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        sessionStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      return next;
    });
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const target = modes.find((m) => m.id === state.mode)!;
    const params = new URLSearchParams();
    if (state.location) params.set("location", state.location);
    if (state.specialty) params.set("specialty", state.specialty);
    if (state.service) params.set("service", state.service);
    if (state.date) params.set("date", state.date);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    sessionStorage.removeItem(LEGACY_STORAGE_KEY);
    router.push(`${target.path}?${params.toString()}`);
  }

  const serviceOptions =
    state.mode === "clinic"
      ? ["Dental chair", "Treatment room", "Consultation room"]
      : state.mode === "professional"
        ? ["Root canal treatment", "Dental implants", "Acne treatment", "Laser procedures"]
        : ["Visiting assignment", "Coverage", "Root canal treatment", "Laser procedures"];

  return (
    <div className="rounded-2xl border border-white/60 bg-white/95 p-4 shadow-[0_20px_60px_rgba(16,42,54,0.18)] backdrop-blur">
      <div className="mb-4 grid grid-cols-1 gap-1 rounded-xl bg-[#F3F6F5] p-1 sm:grid-cols-3">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => update("mode", item.id)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-sm font-medium transition",
              state.mode === item.id
                ? "bg-white text-[#102A36] shadow-sm"
                : "text-[#64748B] hover:text-[#102A36]",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={onSearch} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="hero-location">Location</Label>
            <LocationMultiSelect
              id="hero-location"
              className="mt-1.5"
              value={splitSelected(state.location)}
              onChange={(next) => update("location", next.join(","))}
            />
          </div>
          <div>
            <Label htmlFor="hero-specialty">Specialty</Label>
            <MultiSelect
              id="hero-specialty"
              className="mt-1.5"
              value={splitSelected(state.specialty)}
              onChange={(next) => update("specialty", next.join(","))}
              options={["Dentistry", "Dermatology", "Aesthetic Medicine"]}
              placeholder="Any specialty"
            />
          </div>
          <div>
            <Label htmlFor="hero-service">
              {state.mode === "clinic" ? "Space type" : state.mode === "professional" ? "Procedure" : "Assignment type"}
            </Label>
            <MultiSelect
              id="hero-service"
              className="mt-1.5"
              value={splitSelected(state.service)}
              onChange={(next) => update("service", next.join(","))}
              options={serviceOptions}
              placeholder="Any"
            />
          </div>
          <div>
            <Label htmlFor="hero-date">Date</Label>
            <Input
              id="hero-date"
              className="mt-1.5"
              type="date"
              value={state.date}
              onChange={(e) => update("date", e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full">
          <Search className="h-4 w-4" />
          Search
        </Button>
      </form>
    </div>
  );
}
