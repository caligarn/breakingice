"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function RelayJoinPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();
  const event = useQuery(api.relay.events.getEvent, { code });
  const claimShot = useMutation(api.relay.shots.claimShot);
  const [groupName, setGroupName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [full, setFull] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await claimShot({ code, groupName });
      if (result.full) {
        setFull(true);
        setBusy(false);
        return;
      }
      localStorage.setItem(`mc:relay:group:${result.shotId}`, result.groupKey);
      router.push(`/relay/shot/${result.shotId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not claim a beat.");
      setBusy(false);
    }
  }

  if (event === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-bone/60">No relay found with code {code}.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <p className="text-xs uppercase tracking-[0.3em] text-gold/70">Storyboard Relay</p>
      <h1 className="mt-2 font-display text-4xl font-light">
        {event?.title ?? "…"}
      </h1>
      <p className="mt-3 text-bone/60">
        Your group gets one secret beat of the story. Name yourselves, claim it,
        and don&apos;t show your screen to other groups.
      </p>

      {full ? (
        <div className="card mt-8 border-ember/40">
          <p className="font-display text-2xl">Event full</p>
          <p className="mt-2 text-bone/60">
            Every beat is claimed — ask the host to add a beat, then try again.
          </p>
          <button
            className="btn-ghost mt-4 w-full"
            onClick={() => setFull(false)}
          >
            Try again
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label className="label" htmlFor="group">Group name</label>
            <input
              id="group"
              className="input"
              placeholder="The Carrot Cartel"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={40}
            />
          </div>
          {error ? <p className="text-sm text-ember">{error}</p> : null}
          <button
            className="btn-primary w-full"
            disabled={busy || !groupName.trim() || event?.status === "reveal"}
          >
            {busy ? "Claiming…" : "Claim our beat"}
          </button>
          {event?.status === "reveal" ? (
            <p className="text-sm text-ember">
              The reveal has already started — watch the big screen!
            </p>
          ) : null}
        </form>
      )}
    </main>
  );
}
