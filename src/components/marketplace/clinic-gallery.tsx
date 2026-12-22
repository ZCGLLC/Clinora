"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ClinicPhoto } from "@/types";

export function ClinicGallery({ photos }: { photos: ClinicPhoto[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const current = photos[index] || photos[0];

  function move(delta: number) {
    setIndex((value) => (value + delta + photos.length) % photos.length);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") {
        setIndex((value) => (value + 1) % photos.length);
      }
      if (event.key === "ArrowLeft") {
        setIndex((value) => (value - 1 + photos.length) % photos.length);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  if (!current) return null;

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-[1.4fr_0.8fr]">
        <button
          type="button"
          className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-[#DDF3EE]"
          onClick={() => {
            setIndex(0);
            setOpen(true);
          }}
        >
          <Image src={photos[0].url} alt={photos[0].alt} fill className="object-cover" sizes="(max-width:768px) 100vw, 60vw" priority />
        </button>
        <div className="grid gap-3">
          {photos.slice(1, 3).map((photo, photoIndex) => (
            <button
              key={photo.id}
              type="button"
              className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#DDF3EE]"
              onClick={() => {
                setIndex(photoIndex + 1);
                setOpen(true);
              }}
            >
              <Image src={photo.url} alt={photo.alt} fill className="object-cover" sizes="(max-width:768px) 100vw, 30vw" />
            </button>
          ))}
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#102A36]/90 p-4" role="dialog" aria-modal="true" aria-label="Photograph viewer">
          <button type="button" className="absolute right-4 top-4 rounded-full bg-white p-2" onClick={() => setOpen(false)} aria-label="Close photograph viewer">
            <X className="h-5 w-5" />
          </button>
          <button type="button" className="absolute left-4 rounded-full bg-white p-2" onClick={() => move(-1)} aria-label="Previous photograph">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="relative h-[70vh] w-full max-w-5xl">
            <Image src={current.url} alt={current.alt} fill className="object-contain" sizes="100vw" />
          </div>
          <button type="button" className="absolute right-4 rounded-full bg-white p-2" onClick={() => move(1)} aria-label="Next photograph">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
