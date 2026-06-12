"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import QRJoin from "@/components/shared/QRJoin";
import CodeBadge from "@/components/shared/CodeBadge";

export default function CanvasHostPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const [hostKey, setHostKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setHostKey(localStorage.getItem(`mc:canvas:host:${code}`));
    setOrigin(window.location.origin);
  }, [code]);

  const view = useQuery(
    api.canvas.frames.getHostView,
    hostKey ? { code, hostKey } : "skip"
  );
  const setStatus = useMutation(api.canvas.events.setStatus);
  const triggerAnchor = useMutation(api.canvas.events.triggerAnchor);
  const removeFrame = useMutation(api.canvas.frames.removeFrame);

  if (hostKey !== null && view === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-bone/60">
          This browser doesn&apos;t hold the host key for {code}. Open the event
          from the device that created it.
        </p>
      </main>
    );
  }

  const status = view?.event.status;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold/70">Haiku Canvas · host</p>
          <h1 className="mt-1 font-display text-4xl font-light">{view?.event.title ?? "…"}</h1>
        </div>
        <CodeBadge code={code} />
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-6">
          <div className="card">
            <QRJoin
              url={origin ? `${origin}/canvas/join/${code}` : ""}
              label="Scan to add your haiku"
            />
          </div>
          <div className="card space-y-3">
            <Link href={`/canvas/view/${code}`} className="btn-primary w-full">
              Open the canvas (projector) →
            </Link>
            {status !== "closed" ? (
              <button
                className="btn-ghost w-full"
                onClick={() =>
                  setStatus({
                    code,
                    hostKey: hostKey!,
                    status: status === "paused" ? "open" : "paused",
                  })
                }
                disabled={!hostKey}
              >
                {status === "paused" ? "▶ Resume painting" : "⏸ Pause painting"}
              </button>
            ) : null}
            <button
              className="btn-ghost w-full"
              onClick={() => triggerAnchor({ code, hostKey: hostKey! })}
              disabled={!hostKey || view?.event.anchorNext || status === "closed"}
            >
              {view?.event.anchorNext
                ? "Anchor armed — next frame starts fresh"
                : "⚓ Anchor reset (next frame from scratch)"}
            </button>
            {status !== "closed" ? (
              <button
                className="btn-ghost w-full border-ember/40 text-ember hover:border-ember"
                onClick={() => setStatus({ code, hostKey: hostKey!, status: "closed" })}
                disabled={!hostKey}
              >
                Close the canvas
              </button>
            ) : (
              <p className="text-center text-sm text-ember">Canvas closed.</p>
            )}
          </div>
          <div className="card text-sm text-bone/60">
            <p>{view?.doneCount ?? 0} frames painted</p>
            <p>{view?.queue.length ?? 0} in queue</p>
            {view?.failedCount ? <p className="text-ember">{view.failedCount} failed</p> : null}
            <p className="mt-1 text-xs text-bone/35">
              Ritual: trigger an anchor reset every ~12–15 frames to fight drift.
            </p>
          </div>
        </aside>

        <section className="space-y-3">
          <h2 className="label">Queue</h2>
          {view?.generating ? (
            <div className="card border-gold/40">
              <p className="animate-pulse-soft text-xs uppercase tracking-widest text-gold">
                now painting · {view.generating.authorName}
              </p>
              <p className="mt-2 whitespace-pre-line font-display">{view.generating.haiku}</p>
            </div>
          ) : null}
          {view?.queue.length === 0 && !view?.generating ? (
            <p className="text-bone/40">Queue is empty — point people at the QR code.</p>
          ) : null}
          {view?.queue.map((f, i) => (
            <div key={f.frameId} className="card flex items-start justify-between gap-4 py-4">
              <div>
                <p className="text-xs text-bone/40">
                  #{i + 1} · {f.authorName}
                </p>
                <p className="mt-1 whitespace-pre-line font-display text-sm">{f.haiku}</p>
              </div>
              <button
                className="rounded-md border border-bone/15 px-3 py-1 text-xs text-bone/50 hover:border-ember/50 hover:text-ember"
                onClick={() =>
                  removeFrame({ frameId: f.frameId as Id<"frames">, hostKey: hostKey! })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
