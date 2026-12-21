import { isDemoMode } from "@/lib/config";

export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <div className="demo-banner px-4 py-2 text-center">
      Demonstration mode — fictional data for product exploration. Not production
      healthcare records.
    </div>
  );
}
