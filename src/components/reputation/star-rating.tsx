"use client";

export function StarRating({
  label,
  value,
  onChange,
  allowNa = false,
}: {
  label: string;
  value: number | "na" | null;
  onChange: (value: number | "na") => void;
  allowNa?: boolean;
}) {
  return (
    <fieldset className="rounded-2xl border border-[#E5EAE9] p-3">
      <legend className="px-1 text-sm font-medium text-[#102A36]">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const selected = value === star;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${star} star${star === 1 ? "" : "s"}`}
              onClick={() => onChange(star)}
              className={`h-11 min-w-11 rounded-lg border px-3 text-sm ${selected ? "border-[#087F78] bg-[#DDF3EE] text-[#102A36]" : "border-[#E5EAE9] bg-white text-[#64748B]"}`}
            >
              {star}
            </button>
          );
        })}
        {allowNa ? (
          <button
            type="button"
            role="radio"
            aria-checked={value === "na"}
            onClick={() => onChange("na")}
            className={`h-11 rounded-lg border px-3 text-sm ${value === "na" ? "border-[#087F78] bg-[#DDF3EE]" : "border-[#E5EAE9] bg-white"}`}
          >
            Not applicable
          </button>
        ) : null}
      </div>
    </fieldset>
  );
}
