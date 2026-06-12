"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import ProjectorFrame from "@/components/shared/ProjectorFrame";
import Filmstrip from "@/components/relay/Filmstrip";

export default function RevealPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const reveal = useQuery(api.relay.shots.getReveal, { code });
  const [playIndex, setPlayIndex] = useState<number | null>(null);

  const shots = reveal?.shots ?? [];

  const step = useCallback(
    (delta: number) => {
      setPlayIndex((i) => {
        if (i === null) return delta > 0 ? 0 : null;
        const next = i + delta;
        if (next < 0) return 0;
        if (next >= shots.length) return null; // stepping past the end exits play mode
        return next;
      });
    },
    [shots.length]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " ") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape") setPlayIndex(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  if (reveal === null) {
    return (
      <ProjectorFrame title="Storyboard Relay" code={code}>
        <div className="flex flex-1 items-center justify-center">
          <p className="text-bone/50">No event found with code {code}.</p>
        </div>
      </ProjectorFrame>
    );
  }

  // Blindness: before the host starts the reveal, nothing is shown.
  if (reveal && reveal.status !== "reveal") {
    return (
      <ProjectorFrame title={reveal.title} code={code}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="animate-pulse-soft font-display text-4xl font-light text-bone/70">
            The story is still being shot…
          </p>
          <p className="text-bone/40">Frames appear here the moment the host starts the reveal.</p>
        </div>
      </ProjectorFrame>
    );
  }

  // Full-screen play mode: one frame at a time, beat name + group credit.
  if (playIndex !== null && shots[playIndex]) {
    const shot = shots[playIndex];
    return (
      <main
        className="flex min-h-screen cursor-pointer flex-col items-center justify-center bg-ink px-12 py-10"
        onClick={() => step(1)}
      >
        <div key={shot.shotId} className="animate-crossfade flex flex-col items-center">
          {shot.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shot.imageUrl}
              alt={shot.beatName}
              className="max-h-[72vh] rounded-2xl"
            />
          ) : null}
          <h2 className="mt-6 font-display text-5xl font-light">{shot.beatName}</h2>
          {shot.groupName ? (
            <p className="mt-2 text-xl text-bone/50">a shot by {shot.groupName}</p>
          ) : null}
        </div>
        <p className="mt-8 text-sm text-bone/30">
          {playIndex + 1} / {shots.length} · click or → to continue · esc to exit
        </p>
      </main>
    );
  }

  return (
    <ProjectorFrame title={reveal?.title ?? "Storyboard Relay"} code={code}>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-bone/50">
          {shots.length} shot{shots.length === 1 ? "" : "s"} locked — filling live
        </p>
        <button
          className="btn-primary"
          onClick={() => setPlayIndex(0)}
          disabled={shots.length === 0}
        >
          ▶ Play the story
        </button>
      </div>
      <Filmstrip shots={shots} />
    </ProjectorFrame>
  );
}
