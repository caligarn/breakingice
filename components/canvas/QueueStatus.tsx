"use client";

export default function QueueStatus({
  status,
  queuePosition,
}: {
  status: string;
  queuePosition: number | null;
}) {
  if (status === "queued") {
    return (
      <div className="card text-center">
        <p className="font-display text-4xl text-gold">#{queuePosition ?? "…"}</p>
        <p className="mt-2 text-bone/60">in the chain — watch the big screen while you wait</p>
      </div>
    );
  }
  if (status === "generating") {
    return (
      <div className="card border-gold/40 text-center">
        <p className="animate-pulse-soft font-display text-3xl text-gold">
          Yours is painting…
        </p>
        <p className="mt-2 text-bone/60">Look up — it&apos;s happening on the canvas now.</p>
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="card border-ember/40 text-center">
        <p className="font-display text-2xl text-ember">That one slipped away</p>
        <p className="mt-2 text-bone/60">
          The generation failed (it happens). The chain moved on — submit another if
          the host allows it.
        </p>
      </div>
    );
  }
  return null;
}
