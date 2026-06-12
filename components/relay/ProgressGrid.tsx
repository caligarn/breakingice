"use client";

const STATUS_STYLES: Record<string, string> = {
  open: "border-bone/15 text-bone/40",
  claimed: "border-gold/40 text-gold",
  generating: "border-ember/50 text-ember animate-pulse-soft",
  locked: "border-moss/60 text-moss",
};

export interface ProgressShot {
  shotId: string;
  arcOrder: number;
  beatName: string;
  groupName?: string;
  status: string;
  imageUrl?: string;
  regenCount: number;
}

export default function ProgressGrid({
  shots,
  onReopen,
}: {
  shots: ProgressShot[];
  onReopen?: (shotId: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {shots.map((shot) => (
        <div
          key={shot.shotId}
          className={`rounded-xl border bg-bone/[0.03] p-3 ${STATUS_STYLES[shot.status] ?? ""}`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs uppercase tracking-wider opacity-70">
              Shot {shot.arcOrder}
            </p>
            <p className="text-[10px] uppercase tracking-wider">{shot.status}</p>
          </div>
          <p className="mt-1 truncate font-display text-sm text-bone">{shot.beatName}</p>
          <p className="mt-0.5 h-4 truncate text-xs text-bone/50">
            {shot.groupName ?? "waiting for a group"}
          </p>
          <div className="mt-2 aspect-square overflow-hidden rounded-lg bg-ink">
            {shot.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shot.imageUrl}
                alt={shot.beatName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-2xl text-bone/10">
                ▢
              </div>
            )}
          </div>
          {onReopen && shot.status === "locked" ? (
            <button
              onClick={() => onReopen(shot.shotId)}
              className="mt-2 w-full rounded-md border border-bone/15 py-1 text-xs text-bone/50 hover:border-ember/50 hover:text-ember"
            >
              Reopen
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
