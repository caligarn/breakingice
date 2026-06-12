"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import HaikuInput from "@/components/canvas/HaikuInput";
import QueueStatus from "@/components/canvas/QueueStatus";
import HistoryStrip from "@/components/canvas/HistoryStrip";

export default function CanvasJoinPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const canvas = useQuery(api.canvas.frames.getCanvas, { code });
  const submitHaiku = useMutation(api.canvas.frames.submitHaiku);

  const [authorName, setAuthorName] = useState("");
  const [lines, setLines] = useState<[string, string, string]>(["", "", ""]);
  const [frameId, setFrameId] = useState<Id<"frames"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Survive refreshes mid-event.
  useEffect(() => {
    const saved = localStorage.getItem(`mc:canvas:frame:${code}`);
    if (saved) setFrameId(saved as Id<"frames">);
    const savedName = localStorage.getItem("mc:canvas:name");
    if (savedName) setAuthorName(savedName);
  }, [code]);

  const myFrame = useQuery(
    api.canvas.frames.getMyFrame,
    frameId ? { frameId } : "skip"
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await submitHaiku({
        code,
        authorName,
        haiku: lines.join("\n"),
      });
      localStorage.setItem(`mc:canvas:frame:${code}`, result.frameId);
      localStorage.setItem("mc:canvas:name", authorName);
      setFrameId(result.frameId);
      setLines(["", "", ""]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message.replace(/^.*Uncaught ConvexError:?\s*/, "").split("\n")[0]
          : "Could not submit."
      );
    } finally {
      setBusy(false);
    }
  }

  if (canvas === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-bone/60">No canvas found with code {code}.</p>
      </main>
    );
  }

  const canResubmit = canvas?.multiSubmit && myFrame && myFrame.status === "done";
  const showForm = !frameId || canResubmit || myFrame?.status === "failed";
  const selected =
    canvas?.frames.find((f) => f.frameId === selectedId) ??
    (myFrame?.status === "done"
      ? canvas?.frames.find((f) => f.frameId === myFrame.frameId)
      : undefined) ??
    null;

  return (
    <main className="mx-auto max-w-md space-y-6 px-6 py-10">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-gold/70">Haiku Canvas</p>
        <h1 className="mt-1 font-display text-3xl font-light">{canvas?.title ?? "…"}</h1>
      </header>

      {myFrame && (myFrame.status === "queued" || myFrame.status === "generating") ? (
        <QueueStatus status={myFrame.status} queuePosition={myFrame.queuePosition} />
      ) : null}

      {myFrame?.status === "failed" ? (
        <QueueStatus status="failed" queuePosition={null} />
      ) : null}

      {myFrame?.status === "done" ? (
        <div className="card border-moss/40 text-center">
          <p className="font-display text-2xl text-moss">Your frame is live ✓</p>
          {myFrame.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={myFrame.imageUrl} alt="Your frame" className="mt-3 w-full rounded-xl" />
          ) : null}
          <p className="mt-3 whitespace-pre-line font-display text-sm text-bone/70">
            {myFrame.haiku}
          </p>
        </div>
      ) : null}

      {showForm ? (
        <form onSubmit={onSubmit} className="space-y-4">
          {canResubmit ? (
            <p className="text-sm text-bone/50">
              Multi-submit is on — add another haiku to the back of the queue.
            </p>
          ) : null}
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input
              id="name"
              className="input"
              placeholder="Basho"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={30}
            />
          </div>
          <div>
            <span className="label">Your haiku</span>
            <HaikuInput lines={lines} onChange={setLines} disabled={busy} />
          </div>
          {error ? <p className="text-sm text-ember">{error}</p> : null}
          {canvas?.status === "paused" ? (
            <p className="text-sm text-gold/70">
              Painting is paused — you can still queue up; it generates on resume.
            </p>
          ) : null}
          <button
            className="btn-primary w-full"
            disabled={
              busy ||
              !authorName.trim() ||
              lines.some((l) => !l.trim()) ||
              canvas?.status === "closed"
            }
          >
            {busy ? "Submitting…" : "Add to the chain"}
          </button>
          {canvas?.status === "closed" ? (
            <p className="text-sm text-ember">This canvas is closed.</p>
          ) : null}
        </form>
      ) : null}

      {canvas && canvas.frames.length > 0 ? (
        <section className="space-y-3 border-t border-bone/10 pt-6">
          <p className="label">The chain so far · {canvas.frames.length} frames</p>
          {selected ? (
            <div className="card p-4">
              {selected.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.imageUrl}
                  alt={`Frame ${selected.seq}`}
                  className="w-full rounded-xl"
                />
              ) : null}
              <p className="mt-3 whitespace-pre-line font-display">{selected.haiku}</p>
              <p className="mt-2 text-sm text-bone/50">
                — {selected.authorName} · frame {selected.seq}
              </p>
            </div>
          ) : null}
          <HistoryStrip
            frames={canvas.frames}
            onSelect={setSelectedId}
            selectedId={selectedId ?? selected?.frameId ?? null}
          />
        </section>
      ) : null}
    </main>
  );
}
