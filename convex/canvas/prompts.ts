// Instruction composition for the haiku chain (PRD §7.1 / §7.2).
// Pure TypeScript — testable without Convex.

// Additive framing biases the edit model toward preserving composition,
// the primary drift mitigation for long chains.
export function composeEditInstruction(haiku: string, styleSuffix?: string): string {
  const base =
    "Transform this image according to the following poem, adding new elements " +
    "while preserving the overall composition and what already exists:\n" +
    haiku.trim();
  return styleSuffix?.trim() ? `${base}\n\nStyle: ${styleSuffix.trim()}` : base;
}

// Frame 0 and anchor resets generate fresh from text.
export function composeT2iPrompt(haiku: string, styleSuffix?: string): string {
  const base = `An evocative image of the following poem:\n${haiku.trim()}`;
  return styleSuffix?.trim() ? `${base}\n\nStyle: ${styleSuffix.trim()}` : base;
}

export const HAIKU_LINE_MAX = 40;
export const HAIKU_LINES = 3;

// Soft validation (PRD §4: no strict 5-7-5) — exactly 3 non-empty lines,
// each within the char cap.
export function validateHaiku(raw: string): { ok: true; haiku: string } | { ok: false; error: string } {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length !== HAIKU_LINES) {
    return { ok: false, error: "A haiku here is exactly 3 lines — short / longer / short." };
  }
  for (const line of lines) {
    if (line.length > HAIKU_LINE_MAX) {
      return { ok: false, error: `Keep each line under ${HAIKU_LINE_MAX} characters.` };
    }
  }
  return { ok: true, haiku: lines.join("\n") };
}
