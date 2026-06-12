"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useConvex } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function LandingPage() {
  const convex = useConvex();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function joinWithCode(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const found = await convex.query(api.lookup.byCode, { code });
      if (!found) {
        setError("No event found with that code — double-check with your host.");
      } else {
        router.push(`/${found.game}/join/${found.code}`);
      }
    } catch {
      setError("Something went wrong — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-10 px-6 py-16">
      <header className="text-center">
        <p className="text-sm uppercase tracking-[0.35em] text-gold/70">Machine Cinema</p>
        <h1 className="mt-3 font-display text-5xl font-light sm:text-6xl">Icebreakers</h1>
      </header>

      <form onSubmit={joinWithCode} className="card mx-auto w-full max-w-md">
        <label className="label" htmlFor="join-code">
          Joining an event?
        </label>
        <div className="flex gap-2">
          <input
            id="join-code"
            className="input font-display text-xl uppercase tracking-[0.25em]"
            placeholder="BUNNY7"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoComplete="off"
          />
          <button className="btn-primary" disabled={busy || !code.trim()}>
            {busy ? "…" : "Join"}
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-ember">{error}</p> : null}
      </form>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/canvas/create" className="card group transition-colors hover:border-gold/40">
          <p className="text-xs uppercase tracking-widest text-bone/40">Warm-up · individuals</p>
          <h2 className="mt-2 font-display text-3xl group-hover:text-gold">Haiku Canvas</h2>
          <p className="mt-3 text-sm leading-relaxed text-bone/60">
            One evolving image, edited haiku by haiku. Everyone watches the chain
            grow live on the big screen.
          </p>
          <p className="mt-4 text-sm text-gold/80">Create a canvas →</p>
        </Link>
        <Link href="/relay/create" className="card group transition-colors hover:border-gold/40">
          <p className="text-xs uppercase tracking-widest text-bone/40">Main event · groups of 3–6</p>
          <h2 className="mt-2 font-display text-3xl group-hover:text-gold">Storyboard Relay</h2>
          <p className="mt-3 text-sm leading-relaxed text-bone/60">
            Each group secretly shoots one hero&apos;s-journey beat. The full
            storyboard assembles at the reveal.
          </p>
          <p className="mt-4 text-sm text-gold/80">Create a relay →</p>
        </Link>
      </div>
    </main>
  );
}
