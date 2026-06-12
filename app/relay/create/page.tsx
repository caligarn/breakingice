"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
// Pure TS module (no Convex imports) — safe to share with the client so the
// form and the backend agree on one canonical character and style list.
import { STYLE_PRESETS, DEFAULT_CHARACTER } from "@/convex/relay/beats";
import { FAL_MODELS } from "@/convex/lib/fal";

const MODELS = [
  { id: FAL_MODELS.zImageTurbo, label: "Z-Image Turbo (default — fast, ~$0.005/frame)" },
  { id: FAL_MODELS.fluxSchnell, label: "Flux schnell" },
  { id: FAL_MODELS.fluxDev, label: "Flux dev (slower, higher fidelity)" },
];

export default function CreateRelayPage() {
  const router = useRouter();
  const createEvent = useMutation(api.relay.events.createEvent);
  const [title, setTitle] = useState("");
  const [groupCount, setGroupCount] = useState(8);
  const [characterDesc, setCharacterDesc] = useState(DEFAULT_CHARACTER);
  const [stylePreset, setStylePreset] = useState<string>(STYLE_PRESETS[0].value);
  const [falModel, setFalModel] = useState<string>(MODELS[0].id);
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
              <option key={s.label} value={s.value}>{s.label}</option>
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
