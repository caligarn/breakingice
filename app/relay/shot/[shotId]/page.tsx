"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import BeatCard from "@/components/relay/BeatCard";
import RegenCounter from "@/components/relay/RegenCounter";

export default function ShotWorkspacePage() {
  const params = useParams<{ shotId: string }>();
  const shotId = params.shotId as Id<"shots">;
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setGroupKey(localStorage.getItem(`mc:relay:group:${shotId}`));
  }, [shotId]);

  const shot = useQuery(
    api.relay.shots.getMyShot,
    groupKey ? { shotId, groupKey } : "skip"
  );
  const generateShot = useAction(api.relay.generate.generateShot);
  const lockShot = useMutation(api.relay.shots.lockShot);

  useEffect(() => {
    if (shot?.prompt && !prompt) setPrompt(shot.prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot?.prompt]);

  if (groupKey !== null && shot === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-bone/60">
          This device doesn&apos;t hold the key for this shot — rejoin from the
          phone that claimed it.
        </p>
      </main>
    );
  }

  if (!shot) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="animate-pulse-soft text-bone/40">Loading your beat…</p>
      </main>
    );
  }

  const isLocked = shot.status === "locked";
  const isGenerating = shot.status === "generating" || generating;
  const regensLeft = shot.maxRegens - shot.regenCount;

  async function onGenerate() {
    setError(null);
    setGenerating(true);
    try {
      await generateShot({ shotId, groupKey: groupKey!, prompt });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message.replace(/^.*Uncaught ConvexError:?\s*/, "").split("\n")[0]
          : "Generation failed."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function onLock() {
    setError(null);
    try {
      await lockShot({ shotId, groupKey: groupKey! });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not lock.");
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 px-6 py-10">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-gold/70">
          {shot.eventTitle} · {shot.eventCode}
        </p>
      </header>

      <BeatCard
        beatName={shot.beatName}
        beatGuidance={shot.beatGuidance}
        characterDesc={shot.characterDesc}
        stylePreset={shot.stylePreset}
        groupName={shot.groupName}
      />

      {isLocked ? (
        <div className="card border-moss/50 text-center">
          <p className="font-display text-3xl text-moss">Locked ✓</p>
          <p className="mt-2 text-bone/60">
            Your shot is in the can. Watch the big screen for the reveal.
          </p>
          {shot.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shot.imageUrl}
              alt="Your locked frame"
              className="mt-4 w-full rounded-xl"
            />
          ) : null}
        </div>
      ) : (
        <>
          <div>
            <label className="label" htmlFor="prompt">
              Describe your scene
            </label>
            <textarea
              id="prompt"
              className="input min-h-28"
              placeholder="The bunny stands at the edge of a mushroom forest at dawn, looking back one last time…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              maxLength={400}
              disabled={isGenerating}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <RegenCounter regenCount={shot.regenCount} maxRegens={shot.maxRegens} />
            <button
              className="btn-primary"
              onClick={onGenerate}
              disabled={isGenerating || !prompt.trim() || regensLeft <= 0}
            >
              {isGenerating
                ? "Generating…"
                : shot.imageUrl
                  ? "Regenerate"
                  : "Generate"}
            </button>
          </div>

          {error ? <p className="text-sm text-ember">{error}</p> : null}

          <div className="aspect-square w-full overflow-hidden rounded-2xl border border-bone/10 bg-bone/[0.03]">
            {isGenerating ? (
              <div className="flex h-full items-center justify-center">
                <p className="animate-pulse-soft font-display text-xl text-bone/40">
                  Painting your frame…
                </p>
              </div>
            ) : shot.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shot.imageUrl} alt="Your frame" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center">
                <p className="text-bone/30">
                  Your frame appears here. You get {shot.maxRegens} generations —
                  make them count.
                </p>
              </div>
            )}
          </div>

          {shot.imageUrl && !isGenerating ? (
            <button className="btn-ghost w-full border-moss/50 text-moss hover:border-moss" onClick={onLock}>
              Lock this frame — we&apos;re done
            </button>
          ) : null}
        </>
      )}
    </main>
  );
}
