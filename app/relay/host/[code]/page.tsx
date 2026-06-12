"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import QRJoin from "@/components/shared/QRJoin";
import CodeBadge from "@/components/shared/CodeBadge";
import ProgressGrid from "@/components/relay/ProgressGrid";
import type { Id } from "@/convex/_generated/dataModel";

export default function RelayHostPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const [hostKey, setHostKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [confirmReveal, setConfirmReveal] = useState(false);

  useEffect(() => {
    setHostKey(localStorage.getItem(`mc:relay:host:${code}`));
    setOrigin(window.location.origin);
  }, [code]);

  const view = useQuery(
    api.relay.shots.getHostView,
    hostKey ? { code, hostKey } : "skip"
  );
  const addBeat = useMutation(api.relay.shots.addBeat);
  const reopenShot = useMutation(api.relay.shots.reopenShot);
  const startReveal = useMutation(api.relay.events.startReveal);

  if (hostKey === null && typeof window !== "undefined") {
    // first render before effect, or genuinely missing key
  }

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

  const locked = view?.shots.filter((s) => s.status === "locked").length ?? 0;
  const total = view?.shots.length ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold/70">
            Storyboard Relay · host
          </p>
          <h1 className="mt-1 font-display text-4xl font-light">
            {view?.event.title ?? "…"}
          </h1>
        </div>
        <CodeBadge code={code} />
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-6">
          <div className="card">
            <QRJoin
              url={origin ? `${origin}/relay/join/${code}` : ""}
              label="Groups scan to claim a beat"
            />
          </div>
          <div className="card space-y-3">
            <p className="text-sm text-bone/60">
              {locked} of {total} shots locked
            </p>
            <button
              className="btn-ghost w-full"
              onClick={() => addBeat({ code, hostKey: hostKey! })}
              disabled={!hostKey || view?.event.status === "reveal"}
            >
              + Add a beat (late group)
            </button>
            {view?.event.status === "reveal" ? (
              <Link href={`/relay/reveal/${code}`} className="btn-primary w-full">
                Open reveal screen →
              </Link>
            ) : confirmReveal ? (
              <div className="space-y-2">
                <p className="text-xs text-ember">
                  Reveal ends generation for everyone. Unlocked shots won&apos;t appear.
                </p>
                <button
                  className="btn-primary w-full"
                  onClick={async () => {
                    await startReveal({ code, hostKey: hostKey! });
                  }}
                >
                  Yes — start the reveal
                </button>
                <button className="btn-ghost w-full" onClick={() => setConfirmReveal(false)}>
                  Not yet
                </button>
              </div>
            ) : (
              <button className="btn-primary w-full" onClick={() => setConfirmReveal(true)}>
                Start reveal
              </button>
            )}
          </div>
        </aside>

        <section>
          {view ? (
            <ProgressGrid
              shots={view.shots}
              onReopen={(shotId) =>
                reopenShot({ shotId: shotId as Id<"shots">, hostKey: hostKey! })
              }
            />
          ) : (
            <p className="text-bone/40">Loading…</p>
          )}
        </section>
      </div>
    </main>
  );
}
