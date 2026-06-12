// The modular beat system (PRD §6.2). Pure TypeScript — no Convex imports —
// so the selection/splitting algorithm is unit-testable in isolation.

export interface Beat {
  arcOrder: number;
  beatName: string;
  beatGuidance: string;
  priority: number; // 1 = most essential; lower numbers are kept first
}

export interface BeatSlot {
  arcOrder: number;
  beatName: string;
  beatGuidance: string;
}

export const CANONICAL_BEATS: Beat[] = [
  { arcOrder: 1, beatName: "Ordinary World", priority: 1, beatGuidance: "Show the bunny's everyday life before everything changes" },
  { arcOrder: 2, beatName: "Call to Adventure", priority: 4, beatGuidance: "Something disrupts the bunny's world and demands action" },
  { arcOrder: 3, beatName: "Refusal of the Call", priority: 10, beatGuidance: "The bunny hesitates, doubts, or runs from what's asked" },
  { arcOrder: 4, beatName: "Meeting the Mentor", priority: 7, beatGuidance: "The bunny encounters someone or something that offers guidance" },
  { arcOrder: 5, beatName: "Crossing the Threshold", priority: 5, beatGuidance: "The bunny leaves the familiar world behind — point of no return" },
  { arcOrder: 6, beatName: "Tests, Allies & Enemies", priority: 8, beatGuidance: "The bunny is challenged and learns who can be trusted" },
  { arcOrder: 7, beatName: "Approach to the Inmost Cave", priority: 12, beatGuidance: "The bunny prepares to face the central danger" },
  { arcOrder: 8, beatName: "The Ordeal", priority: 3, beatGuidance: "The bunny confronts its greatest fear or hardest moment" },
  { arcOrder: 9, beatName: "The Reward", priority: 9, beatGuidance: "The bunny seizes what it came for" },
  { arcOrder: 10, beatName: "The Road Back", priority: 11, beatGuidance: "The bunny begins the journey home — but it's not over" },
  { arcOrder: 11, beatName: "Resurrection", priority: 6, beatGuidance: "A final test transforms the bunny completely" },
  { arcOrder: 12, beatName: "Return with the Elixir", priority: 2, beatGuidance: "The bunny comes home changed, bringing something back" },
];

export const MIN_GROUPS = 3;
export const MAX_GROUPS = 20;

function byPriority(a: Beat, b: Beat): number {
  return a.priority - b.priority;
}

function splitBeat(beat: Beat): [BeatSlot, BeatSlot] {
  return [
    {
      arcOrder: beat.arcOrder + 0.1,
      beatName: `${beat.beatName} — the moment before`,
      beatGuidance: `${beat.beatGuidance} (show the moment just before it happens)`,
    },
    {
      arcOrder: beat.arcOrder + 0.2,
      beatName: `${beat.beatName} — the aftermath`,
      beatGuidance: `${beat.beatGuidance} (show the immediate aftermath)`,
    },
  ];
}

/**
 * Select N beat slots for N groups.
 *  - N ≤ 12 → the N highest-priority beats, ordered by arc position.
 *  - N > 12 → all 12 beats, with the (N − 12) highest-priority beats split
 *    into "moment before" / "aftermath" sub-shots (supports up to 20+).
 */
export function selectBeats(n: number): BeatSlot[] {
  const count = Math.max(MIN_GROUPS, Math.min(MAX_GROUPS, Math.round(n)));
  if (count <= CANONICAL_BEATS.length) {
    return [...CANONICAL_BEATS]
      .sort(byPriority)
      .slice(0, count)
      .sort((a, b) => a.arcOrder - b.arcOrder)
      .map(({ arcOrder, beatName, beatGuidance }) => ({ arcOrder, beatName, beatGuidance }));
  }
  const splitCount = count - CANONICAL_BEATS.length;
  const toSplit = new Set(
    [...CANONICAL_BEATS].sort(byPriority).slice(0, splitCount).map((b) => b.arcOrder)
  );
  const slots: BeatSlot[] = [];
  for (const beat of CANONICAL_BEATS) {
    if (toSplit.has(beat.arcOrder)) {
      slots.push(...splitBeat(beat));
    } else {
      slots.push({ arcOrder: beat.arcOrder, beatName: beat.beatName, beatGuidance: beat.beatGuidance });
    }
  }
  return slots.sort((a, b) => a.arcOrder - b.arcOrder);
}

/**
 * Pick the slot a facilitator's "add a beat" creates, given the arc orders
 * already present in the event:
 *  - if any canonical beat is unused → the highest-priority unused beat;
 *  - otherwise → a fresh sub-shot on the highest-priority beat with the
 *    fewest existing slots ("another angle").
 */
export function nextBeat(existingArcOrders: number[]): BeatSlot {
  const usedBases = new Set(existingArcOrders.map((o) => Math.floor(o)));
  const unused = CANONICAL_BEATS.filter((b) => !usedBases.has(b.arcOrder)).sort(byPriority);
  if (unused.length > 0) {
    const { arcOrder, beatName, beatGuidance } = unused[0];
    return { arcOrder, beatName, beatGuidance };
  }
  let target: Beat = CANONICAL_BEATS[0];
  let targetSlots = Number.POSITIVE_INFINITY;
  for (const beat of [...CANONICAL_BEATS].sort(byPriority)) {
    const slots = existingArcOrders.filter((o) => Math.floor(o) === beat.arcOrder).length;
    if (slots < targetSlots) {
      target = beat;
      targetSlots = slots;
    }
  }
  // Sub-shot orders for a base climb .1, .2, .3… — find the next free one.
  let suffix = 1;
  const taken = new Set(existingArcOrders.map((o) => Math.round(o * 10)));
  while (taken.has(target.arcOrder * 10 + suffix)) suffix++;
  return {
    arcOrder: target.arcOrder + suffix / 10,
    beatName: `${target.beatName} — another angle`,
    beatGuidance: `${target.beatGuidance} (a different moment or perspective within this beat)`,
  };
}

// Locked prompt prefix (PRD §6.3) — groups only ever write the scene. The
// style and the canonical character description are injected server-side on
// every generation and re-asserted as invariant, so no group prompt can
// redesign the hero.
export function composeShotPrompt(
  stylePreset: string,
  characterDesc: string,
  groupPrompt: string
): string {
  return (
    `Storyboard frame, ${stylePreset}. ` +
    `The hero of every frame is ${characterDesc} — always this exact character, ` +
    `with identical design, colors, and outfit in every shot. ` +
    `Scene: ${groupPrompt}`
  );
}

// Preset labels are what facilitators pick; the values are fuller style
// strings, because short phrases let the model drift across the 8–20 frames
// that different groups generate blind.
export const STYLE_PRESETS = [
  {
    label: "anime watercolor",
    value:
      "soft anime watercolor illustration, delicate ink linework, pastel " +
      "color washes, gentle natural lighting, clean expressive character art",
  },
  {
    label: "pencil sketch storyboard",
    value:
      "rough graphite pencil storyboard sketch, loose expressive linework, " +
      "monochrome with light gray washes",
  },
  {
    label: "cinematic concept art",
    value: "cinematic concept art, painterly, dramatic lighting, wide film framing",
  },
  {
    label: "noir ink",
    value: "high-contrast noir ink illustration, bold black shadows, dramatic chiaroscuro",
  },
] as const;

export const DEFAULT_STYLE = STYLE_PRESETS[0].value;

// The canonical rabbit. Specific on purpose: body shape, eyes, ear pose, and
// outfit are what keep independently generated frames reading as one hero.
export const DEFAULT_CHARACTER =
  "a small white bunny rabbit with a round compact body, short fluffy tail, " +
  "large dark expressive eyes, one floppy left ear and one upright right ear, " +
  "and a red bandana tied around its neck";
