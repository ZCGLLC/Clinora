"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { KARACHI_AREAS } from "@/lib/demo/constants";
import { cn } from "@/lib/utils";

const modes = [
  { id: "clinic", label: "Rent a Clinic", path: "/clinics" },
  { id: "professional", label: "Find a Specialist", path: "/professionals" },
  { id: "opportunity", label: "Find Work", path: "/opportunities" },
] as const;

const STORAGE_KEY = "clinora.search";

type SearchState = {
  mode: (typeof modes)[number]["id"];
  location: string;
  specialty: string;
  service: string;
  date: string;
};

const defaults: SearchState = {
  mode: "clinic",
  location: "Karachi",
  specialty: "Dentistry",
  service: "Any",
  date: "",
};

export function HeroSearch() {
  const router = useRouter();
  const [state, setState] = useState<SearchState>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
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
      if (ready) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const target = modes.find((m) => m.id === state.mode)!;
    const params = new URLSearchParams();
    if (state.location) params.set("location", state.location);
    if (state.specialty) params.set("specialty", state.specialty);
    if (state.service !== "Any") params.set("service", state.service);
    if (state.date) params.set("date", state.date);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    router.push(`${target.path}?${params.toString()}`);
  }

  const serviceOptions =
    state.mode === "clinic"
      ? ["Any", "Dental chair", "Treatment room", "Consultation room"]
      : state.mode === "professional"
        ? ["Any", "Root canal treatment", "Dental implants", "Acne treatment", "Laser procedures"]
        : ["Any", "Visiting assignment", "Coverage", "Root canal treatment", "Laser procedures"];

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
            <Select
              id="hero-location"
              className="mt-1.5"
              value={state.location}
              onChange={(e) => update("location", e.target.value)}
            >
              <option>Karachi</option>
              {KARACHI_AREAS.map((area) => (
                <option key={area}>{area}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="hero-specialty">Specialty</Label>
            <Select
              id="hero-specialty"
              className="mt-1.5"
              value={state.specialty}
              onChange={(e) => update("specialty", e.target.value)}
            >
              <option>Dentistry</option>
              <option>Dermatology</option>
              <option>Aesthetic Medicine</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="hero-service">
              {state.mode === "clinic" ? "Space type" : state.mode === "professional" ? "Procedure" : "Assignment type"}
            </Label>
            <Select
              id="hero-service"
              className="mt-1.5"
              value={state.service}
              onChange={(e) => update("service", e.target.value)}
            >
              {serviceOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </Select>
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
