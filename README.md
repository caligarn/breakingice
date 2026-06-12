# Machine Cinema Icebreakers

One web platform hosting two live-event icebreakers for GenJam-style workshops:

| | **Haiku Canvas** (warm-up) | **Storyboard Relay** (main icebreaker) |
|---|---|---|
| Unit | Individuals | Groups of 3–6 |
| Mechanic | Each haiku **edits** one evolving image, strictly sequential | Each group secretly shoots one **hero's journey beat**, in parallel |
| Output | One 30–40 frame poem-image chain | An N-shot storyboard, revealed at the end |
| Blindness | None — the room watches everything live | Total — groups see only their beat until the reveal |

Zero friction (QR join, no accounts), realtime (Convex reactive queries), AI-generative (fal.ai). One repo, one Convex backend, one Vercel deploy, one `FAL_KEY`.

## Stack

- **Next.js 14 (App Router) + TypeScript + Tailwind** — UI layer only; no API routes anywhere.
- **Convex** — database, realtime, and all server logic (queries/mutations/actions). Transactional mutations make beat-claiming and the canvas queue race-safe.
- **fal.ai** — called only from Convex actions; `FAL_KEY` never reaches the browser.
- **Convex file storage** — every generated image is mirrored to permanent storage (fal CDN URLs expire).

## Setup

```bash
npm install
npx convex dev          # creates the Convex project, regenerates convex/_generated, serves backend
npm run dev             # Next.js on :3000 (NEXT_PUBLIC_CONVEX_URL goes in .env.local)
```

Generation key (set on the Convex deployment — never in this repo):

```bash
npx convex env set FAL_KEY <your-fal-key>
```

**Mock mode:** leave `FAL_KEY` unset (or set it to `mock`) and all generation renders local SVG placeholders with simulated latency — the full platform (queues, regen caps, reveals, projector pages) works end to end at zero cost.

Deploy: `npx convex deploy` + Vercel (set `NEXT_PUBLIC_CONVEX_URL` in the Vercel env).

## Repo map

```
app/
  page.tsx                    landing: create either game / join with a code
  relay/   create · host/[code] · join/[code] · shot/[shotId] · reveal/[code] (projector)
  canvas/  create · host/[code] · join/[code] · view/[code] (projector)
convex/
  schema.ts                   both games' tables
  relay/   beats.ts (beat table + selection algorithm) · events · shots · generate
  canvas/  prompts.ts (instruction composition) · events · frames · generate (serialized queue)
  lib/     fal.ts (wrapper + mock mode) · codes.ts · keys.ts
components/
  shared/  QRJoin · ProjectorFrame · CodeBadge
  relay/   BeatCard · RegenCounter · Filmstrip · ProgressGrid
  canvas/  HaikuInput · CanvasHero · HistoryStrip · QueueStatus
```

## The load-bearing pieces

- **Beat-priority system** (`convex/relay/beats.ts`): a canonical 12-beat hero's journey, each beat ranked by priority. N groups → the N highest-priority beats in arc order (3 groups = beginning/middle/end; >12 splits top beats into before/aftermath sub-shots, up to 20). Pure TS, no Convex imports, unit-testable.
- **Locked prompt prefix** (`composeShotPrompt`): `Storyboard frame, {style}, featuring {character}. Scene: {groupPrompt}` — groups can never alter character or style.
- **Regen cap**: the attempt is reserved in a transactional mutation *before* any fal call, so concurrent taps can't exceed the cap; if the model fails, the attempt is refunded.
- **Serialized queue** (`convex/canvas/generate.ts`): a single `processing` flag flipped only inside transactional mutations guarantees exactly one worker chain per event. Each frame edits the previous head; `seq` is assigned at completion so failures never leave holes. Anchor resets (host-triggered) switch the next frame to text-to-image — the drift escape hatch.
- **Blindness**: no query reachable by a group returns another shot; `getReveal` returns nothing until the host flips the event to reveal.

## Lightweight auth

Event creation returns a `hostKey`; claiming a relay beat returns a `groupKey`. Both live in the creating device's `localStorage` (`mc:relay:host:{code}` etc.) and gate every privileged mutation. No accounts, no logins.

## Notes & deviations from the PRD

- `canvasEvents.anchorNext` was added to the schema to carry the host's "anchor reset" to whichever frame the queue picks up next.
- Relay events are created directly in `active` status (claimable immediately); the `lobby` literal remains in the schema for a future explicit-start flow.
- `convex/_generated/` is committed (Convex's recommendation) so Vercel builds don't need codegen. `npx convex dev` regenerates it identically.
- **Verify fal endpoint IDs before a real event** (they version frequently): the relay default is `fal-ai/z-image/turbo` (~$0.005/frame), with `fal-ai/flux/schnell` / `fal-ai/flux/dev` as alternatives; canvas uses `fal-ai/bytedance/seedream/v4/edit` + `.../text-to-image` and `fal-ai/nano-banana/edit`. All are per-event config — override at creation without a redeploy. Same for the request/response shapes in `convex/lib/fal.ts` (`image_urls`, `images[0].url`).
- If the queue worker ever dies between scheduling steps (action crash mid-flight), pause → resume on the host page restarts the chain.
