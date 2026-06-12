"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import ProjectorFrame from "@/components/shared/ProjectorFrame";
import CanvasHero from "@/components/canvas/CanvasHero";
import HistoryStrip from "@/components/canvas/HistoryStrip";

// THE CANVAS — projector page. Everything is reactive: the hero crossfades the
// instant a frame completes, the strip auto-scrolls, the now-painting badge
// tracks the queue.
export default function CanvasViewPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const canvas = useQuery(api.canvas.frames.getCanvas, { code });

  if (canvas === null) {
    return (
      <ProjectorFrame title="Haiku Canvas" code={code}>
        <div className="flex flex-1 items-center justify-center">
          <p className="text-bone/50">No canvas found with code {code}.</p>
        </div>
      </ProjectorFrame>
    );
  }

  const frames = canvas?.frames ?? [];
  const head = frames.length > 0 ? frames[frames.length - 1] : null;

  return (
    <ProjectorFrame title={canvas?.title ?? "Haiku Canvas"} code={code}>
      <div className="flex flex-1 flex-col">
        <div className="min-h-0 flex-1">
          <CanvasHero
            frame={
              head
                ? {
                    frameId: head.frameId,
                    imageUrl: head.imageUrl,
                    haiku: head.haiku,
                    authorName: head.authorName,
                    seq: head.seq,
                  }
                : null
            }
            nowPainting={canvas?.nowPainting ?? null}
          />
        </div>

        <footer className="mt-6">
          <div className="mb-2 flex items-baseline justify-between text-sm text-bone/40">
            <p>
              {frames.length} frame{frames.length === 1 ? "" : "s"} in the chain
              {canvas?.queueDepth ? ` · ${canvas.queueDepth} waiting` : ""}
            </p>
            {canvas?.status === "paused" ? (
              <p className="text-gold/70">paused</p>
            ) : null}
          </div>
          <HistoryStrip frames={frames} />
        </footer>
      </div>
    </ProjectorFrame>
  );
}
