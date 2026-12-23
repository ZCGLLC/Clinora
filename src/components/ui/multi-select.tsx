"use client";

import { useEffect, useId, useRef, useState } from "react";
import { splitSelected } from "@/lib/selection";
import { cn } from "@/lib/utils";

export { splitSelected };

type Option = string | { value: string; label: string };

function optionValue(option: Option) {
  return typeof option === "string" ? option : option.value;
}

function optionLabel(option: Option) {
  return typeof option === "string" ? option : option.label;
}

export function MultiSelect({
  id,
  name,
  options,
  defaultValue = "",
  value,
  onChange,
  placeholder = "Any",
  className,
}: {
  id?: string;
  name?: string;
  options: readonly Option[];
  defaultValue?: string;
  value?: string[];
  onChange?: (next: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState(() => splitSelected(defaultValue));
  const selected = value ?? internal;

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  function commit(next: string[]) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  function toggle(option: string) {
    commit(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
  }

  const summary =
    selected.length === 0
      ? placeholder
      : selected
          .map((item) => options.map(optionValue).includes(item) ? optionLabel(options.find((option) => optionValue(option) === item) || item) : item)
          .join(", ");

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {name ? <input type="hidden" name={name} value={selected.join(",")} /> : null}
      <button
        id={controlId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-[#E5EAE9] bg-white px-3.5 py-2 text-left text-sm text-[#142D36] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F78]/30"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="truncate">{summary}</span>
        <span aria-hidden="true" className="ml-2 text-[#64748B]">▾</span>
      </button>
      {open ? (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-[#E5EAE9] bg-white p-2 shadow-lg"
        >
          <button
            type="button"
            className="mb-1 w-full rounded-lg px-2 py-2 text-left text-sm text-[#087F78] hover:bg-[#F3F6F5]"
            onClick={() => commit([])}
          >
            {placeholder}
          </button>
          {options.map((option) => {
            const item = optionValue(option);
            const checked = selected.includes(item);
            return (
              <label key={item} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-[#F3F6F5]">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(item)}
                />
                <span>{optionLabel(option)}</span>
              </label>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
