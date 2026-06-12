"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

const STYLE_PRESETS = [
  "pencil sketch storyboard",
  "cinematic concept art",
  "Ghibli-style watercolor",
  "noir ink",
];

const MODELS = [
  { id: "fal-ai/flux/schnell", label: "Flux schnell (fast, pennies per event)" },
  { id: "fal-ai/flux/dev", label: "Flux dev (higher quality for projection)" },
];

const DEFAULT_CHARACTER =
  "a small white bunny rabbit with one floppy ear and a red bandana";

export default function CreateRelayPage() {
  const router = useRouter();
  const createEvent = useMutation(api.relay.events.createEvent);
  const [title, setTitle] = useState("");
  const [groupCount, setGroupCount] = useState(8);
  const [characterDesc, setCharacterDesc] = useState(DEFAULT_CHARACTER);
  const [stylePreset, setStylePreset] = useState(STYLE_PRESETS[0]);
  const [falModel, setFalModel] = useState(MODELS[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { code, hostKey } = await createEvent({
        title,
        groupCount,
        characterDesc,
        stylePreset,
        falModel,
      });
      localStorage.setItem(`mc:relay:host:${code}`, hostKey);
      router.push(`/relay/host/${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the event.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <p className="text-xs uppercase tracking-[0.3em] text-gold/70">Storyboard Relay</p>
      <h1 className="mt-2 font-display text-4xl font-light">Create an event</h1>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <div>
          <label className="label" htmlFor="title">Event title</label>
          <input
            id="title"
            className="input"
            placeholder="GenJam Storyboard Relay"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="groups">
            Number of groups — <span className="text-gold">{groupCount}</span>
          </label>
          <input
            id="groups"
            type="range"
            min={3}
            max={20}
            value={groupCount}
            onChange={(e) => setGroupCount(Number(e.target.value))}
            className="w-full accent-[#d9a441]"
          />
          <p className="mt-1 text-xs text-bone/40">
            3 groups → beginning / middle / end · 12 → full hero&apos;s journey ·
            up to 20 with sub-shots. You can add beats live for late groups.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="character">Shared character (locked into every frame)</label>
          <textarea
            id="character"
            className="input min-h-20"
            value={characterDesc}
            onChange={(e) => setCharacterDesc(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="style">Style preset</label>
          <select
            id="style"
            className="input"
            value={stylePreset}
            onChange={(e) => setStylePreset(e.target.value)}
          >
            {STYLE_PRESETS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="model">Image model</label>
          <select
            id="model"
            className="input"
            value={falModel}
            onChange={(e) => setFalModel(e.target.value)}
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>

        {error ? <p className="text-sm text-ember">{error}</p> : null}

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Creating…" : "Create event"}
        </button>
      </form>
    </main>
  );
}
