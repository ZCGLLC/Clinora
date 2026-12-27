import Link from "@/components/ui/link";
import type { Clinic } from "@/types";

function boundsFor(clinics: Clinic[]) {
  const lats = clinics.map((clinic) => clinic.latitude);
  const lngs = clinics.map((clinic) => clinic.longitude);
  const minLat = Math.min(...lats, 24.8) - 0.4;
  const maxLat = Math.max(...lats, 34) + 0.4;
  const minLng = Math.min(...lngs, 66.9) - 0.4;
  const maxLng = Math.max(...lngs, 74.4) + 0.4;
  return { minLat, maxLat, minLng, maxLng };
}

export function DemoMap({
  clinics,
}: {
  clinics: Clinic[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5EAE9] bg-[#F3F6F5]">
      <div className="border-b border-[#E5EAE9] bg-white px-4 py-3 text-sm text-[#64748B]">
        Demonstration map of Karachi, Islamabad, Lahore, Peshawar and Quetta. Pins show approximate listing areas, not confirmed street addresses.
      </div>
      <div className="relative h-[420px] w-full">
        <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label="Demonstration map of clinic neighbourhoods">
          <rect width="100" height="100" fill="#E7F2F0" />
          <path d="M8 70 C 20 40, 40 30, 62 38 C 80 44, 90 60, 86 78 C 70 90, 30 88, 8 70 Z" fill="#D5E8E4" />
          {clinics.map((clinic) => {
            const bounds = boundsFor(clinics);
            const x = ((clinic.longitude - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
            const y = (1 - (clinic.latitude - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 100;
            return (
              <g key={clinic.id}>
                <circle cx={x} cy={y} r="1.8" fill="#087F78" />
                <text x={x + 2.2} y={y + 1} fontSize="3" fill="#102A36">
                  {clinic.city}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="grid gap-2 p-4 sm:grid-cols-2">
        {clinics.map((clinic) => (
          <li key={clinic.id}>
            <Link href={`/clinics/${clinic.slug}`} className="text-sm text-[#087F78] hover:underline">
              {clinic.name} · {clinic.area}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
