"use client";

export interface HeroFrame {
  frameId: string;
  imageUrl?: string;
  haiku: string;
  authorName: string;
  seq: number;
}

export default function CanvasHero({
  frame,
  nowPainting,
}: {
  frame: HeroFrame | null;
  nowPainting: { authorName: string; haiku: string } | null;
}) {
  return (
    <div className="relative flex h-full items-center justify-center">
      {frame?.imageUrl ? (
        // key forces a remount per frame → slow crossfade on every new head
        <div key={frame.frameId} className="animate-crossfade relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={frame.imageUrl}
            alt={`Frame ${frame.seq}`}
            className="max-h-[70vh] rounded-2xl"
          />
          <div className="absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-ink/90 to-transparent p-6 pt-16">
            <p className="whitespace-pre-line font-display text-2xl leading-relaxed text-bone">
              {frame.haiku}
            </p>
            <p className="mt-2 text-sm text-bone/50">— {frame.authorName} · frame {frame.seq}</p>
          </div>
        </div>
      ) : (
        <p className="font-display text-3xl font-light text-bone/30">
          The canvas is blank — first haiku paints it.
        </p>
      )}

      {nowPainting ? (
        <div className="absolute right-0 top-0 max-w-xs rounded-xl border border-gold/40 bg-ink/80 p-4 backdrop-blur">
          <p className="animate-pulse-soft text-xs uppercase tracking-widest text-gold">
            now painting · {nowPainting.authorName}
          </p>
          <p className="mt-2 whitespace-pre-line font-display text-sm text-bone/80">
            {nowPainting.haiku}
          </p>
        </div>
      ) : null}
    </div>
  );
}
