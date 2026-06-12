"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

const EDIT_MODELS = [
  { id: "fal-ai/bytedance/seedream/v4/edit", label: "Seedream edit (default — detailed, fast)" },
  { id: "fal-ai/nano-banana/edit", label: "Nano Banana edit (fastest, most consistent)" },
];

export default function CreateCanvasPage() {
  const router = useRouter();
  const createEvent = useMutation(api.canvas.events.createEvent);
  const [title, setTitle] = useState("");
  const [seedPrompt, setSeedPrompt] = useState("");
  const [styleSuffix, setStyleSuffix] = useState("");
  const [multiSubmit, setMultiSubmit] = useState(false);
  const [falEditModel, setFalEditModel] = useState(EDIT_MODELS[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { code, hostKey } = await createEvent({
        title,
        seedPrompt: seedPrompt.trim() || undefined,
        styleSuffix: styleSuffix.trim() || undefined,
        multiSubmit,
        falEditModel,
      });
      localStorage.setItem(`mc:canvas:host:${code}`, hostKey);
      router.push(`/canvas/host/${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the event.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <p className="text-xs uppercase tracking-[0.3em] text-gold/70">Haiku Canvas</p>
      <h1 className="mt-2 font-display text-4xl font-light">Create a canvas</h1>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <div>
          <label className="label" htmlFor="title">Event title</label>
          <input
            id="title"
            className="input"
            placeholder="GenJam Haiku Canvas"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="seed">Opening prompt (optional)</label>
          <textarea
            id="seed"
            className="input min-h-20"
            placeholder="A quiet harbor town at dusk, lanterns reflecting on still water…"
            value={seedPrompt}
            onChange={(e) => setSeedPrompt(e.target.value)}
          />
          <p className="mt-1 text-xs text-bone/40">
            If set, frame 0 generates before anyone arrives. Otherwise the first
            haiku paints the blank canvas.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="suffix">Style suffix (optional)</label>
          <input
            id="suffix"
            className="input"
            placeholder="dreamy watercolor, muted palette"
            value={styleSuffix}
            onChange={(e) => setStyleSuffix(e.target.value)}
          />
          <p className="mt-1 text-xs text-bone/40">
            Appended to every generation — keeps a long chain visually coherent.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="editmodel">Edit model</label>
          <select
            id="editmodel"
            className="input"
            value={falEditModel}
            onChange={(e) => setFalEditModel(e.target.value)}
          >
            {EDIT_MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={multiSubmit}
            onChange={(e) => setMultiSubmit(e.target.checked)}
            className="h-5 w-5 accent-[#d9a441]"
          />
          <span className="text-sm text-bone/70">
            Multi-submit — people can rejoin the back of the queue after their
            frame completes
          </span>
        </label>

        {error ? <p className="text-sm text-ember">{error}</p> : null}

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Creating…" : "Create canvas"}
        </button>
      </form>
    </main>
  );
}
