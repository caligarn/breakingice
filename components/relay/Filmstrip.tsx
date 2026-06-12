"use client";

export interface RevealShot {
  shotId: string;
  arcOrder: number;
  beatName: string;
  groupName?: string;
  imageUrl?: string;
}

export default function Filmstrip({ shots }: { shots: RevealShot[] }) {
  return (
    <div className="grid grid-cols-3 gap-6 lg:grid-cols-4">
      {shots.map((shot, i) => (
        <figure key={shot.shotId} className="animate-crossfade">
          <div className="aspect-square overflow-hidden rounded-xl border border-bone/10 bg-bone/[0.03]">
            {shot.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shot.imageUrl}
                alt={shot.beatName}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <figcaption className="mt-2">
            <p className="font-display text-lg leading-tight text-bone/90">
              {i + 1}. {shot.beatName}
            </p>
            {shot.groupName ? (
              <p className="text-sm text-bone/50">{shot.groupName}</p>
            ) : null}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
