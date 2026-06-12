"use client";

import { useEffect, useRef } from "react";

export interface StripFrame {
  frameId: string;
  imageUrl?: string;
  authorName: string;
  seq: number;
}

export default function HistoryStrip({
  frames,
  onSelect,
  selectedId,
}: {
  frames: StripFrame[];
  onSelect?: (frameId: string) => void;
  selectedId?: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Auto-scroll to the newest frame as the chain grows.
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
  }, [frames.length]);

  return (
    <div ref={ref} className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
      {frames.map((f) => (
        <button
          key={f.frameId}
          onClick={() => onSelect?.(f.frameId)}
          className={`shrink-0 text-left ${onSelect ? "cursor-pointer" : "cursor-default"}`}
        >
          <div
            className={`h-24 w-24 overflow-hidden rounded-lg border ${
              selectedId === f.frameId ? "border-gold" : "border-bone/10"
            }`}
          >
            {f.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.imageUrl} alt={`Frame ${f.seq}`} className="h-full w-full object-cover" />
            ) : null}
          </div>
          <p className="mt-1 w-24 truncate text-center text-xs text-bone/40">
            {f.seq}. {f.authorName}
          </p>
        </button>
      ))}
    </div>
  );
}
