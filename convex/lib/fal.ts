// Shared fal.ai wrapper. Called ONLY from Convex actions — FAL_KEY lives in
// the Convex deployment env (`npx convex env set FAL_KEY <key>`) and never
// reaches the browser.
//
// Mock mode: if FAL_KEY is unset or starts with "mock", we skip fal entirely
// and render an SVG placeholder locally (still mirrored to storage), so the
// whole platform — queues, caps, reveals — can be exercised at zero cost.
//
// NOTE (PRD §7.3 / Open Question 5): fal endpoint IDs version frequently.
// The defaults below should be re-verified against https://fal.ai/models
// before a real event. They are per-event config, so a stale default can be
// overridden at creation time without a redeploy.

import type { ActionCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

export const FAL_MODELS = {
  zImageTurbo: "fal-ai/z-image/turbo",
  fluxSchnell: "fal-ai/flux/schnell",
  fluxDev: "fal-ai/flux/dev",
  seedreamEdit: "fal-ai/bytedance/seedream/v4/edit",
  seedreamT2i: "fal-ai/bytedance/seedream/v4/text-to-image",
  nanoBananaEdit: "fal-ai/nano-banana/edit",
} as const;

// Resolution lock (PRD §7.2): every generation in both games uses one fixed
// square resolution so edit-chain artifacts don't compound from resizing.
export const IMAGE_SIZE = { width: 1024, height: 1024 };

export interface GenResult {
  url: string; // permanent Convex storage URL
  storageId: Id<"_storage">;
}

function falKey(): string | null {
  const key = process.env.FAL_KEY;
  if (!key || key.startsWith("mock")) return null;
  return key;
}

async function callFalOnce(
  model: string,
  input: Record<string, unknown>,
  key: string
): Promise<string> {
  const res = await fetch(`https://fal.run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`fal ${model} failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    images?: Array<{ url?: string }>;
    image?: { url?: string };
  };
  const url = json.images?.[0]?.url ?? json.image?.url;
  if (!url) throw new Error(`fal ${model} returned no image url`);
  return url;
}

// Retry-once semantics (PRD §5.3): one transient failure is absorbed; the
// second failure propagates to the caller, which marks the unit failed.
async function callFal(
  model: string,
  input: Record<string, unknown>,
  key: string
): Promise<string> {
  try {
    return await callFalOnce(model, input, key);
  } catch {
    return await callFalOnce(model, input, key);
  }
}

// fal CDN URLs may expire — mirror every output into Convex storage and hand
// back a permanent URL (PRD §5.1).
async function mirrorToStorage(ctx: ActionCtx, sourceUrl: string): Promise<GenResult> {
  const res = await fetch(sourceUrl);
  if (!res.ok) throw new Error(`failed to fetch generated image (${res.status})`);
  const blob = await res.blob();
  const storageId = await ctx.storage.store(blob);
  const url = await ctx.storage.getUrl(storageId);
  if (!url) throw new Error("storage url unavailable");
  return { url, storageId };
}

// ── Mock generation ───────────────────────────────────────────────

function hashHue(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h) % 360;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mockSvg(label: string, text: string): Blob {
  const hue = hashHue(text);
  const lines = text.split(/\s+/).reduce<string[]>((acc, word) => {
    const last = acc[acc.length - 1];
    if (last !== undefined && (last + " " + word).length <= 38) {
      acc[acc.length - 1] = last + " " + word;
    } else if (acc.length < 8) {
      acc.push(word);
    }
    return acc;
  }, []);
  const tspans = lines
    .map(
      (l, i) =>
        `<tspan x="64" dy="${i === 0 ? 0 : 44}">${escapeXml(l)}</tspan>`
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(${hue},45%,22%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 60) % 360},50%,12%)"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#g)"/>
  <circle cx="${200 + (hue % 600)}" cy="${300 + (hue % 350)}" r="160" fill="hsl(${(hue + 150) % 360},55%,55%)" opacity="0.5"/>
  <text x="64" y="120" font-family="Georgia, serif" font-size="30" fill="#f5f1ea" opacity="0.7">${escapeXml(label)} · MOCK</text>
  <text x="64" y="220" font-family="Georgia, serif" font-size="36" fill="#f5f1ea">${tspans}</text>
</svg>`;
  return new Blob([svg], { type: "image/svg+xml" });
}

async function mockResult(ctx: ActionCtx, label: string, text: string): Promise<GenResult> {
  // Simulate model latency so queue/status UI is observable in dev.
  await new Promise((r) => setTimeout(r, 1200));
  const storageId = await ctx.storage.store(mockSvg(label, text));
  const url = await ctx.storage.getUrl(storageId);
  if (!url) throw new Error("storage url unavailable");
  return { url, storageId };
}

// ── Public wrapper functions (PRD §5.3) ──────────────────────────

export async function textToImage(
  ctx: ActionCtx,
  model: string,
  prompt: string,
  opts: { width?: number; height?: number } = {}
): Promise<GenResult> {
  const key = falKey();
  if (!key) return mockResult(ctx, "t2i", prompt);
  const url = await callFal(
    model,
    {
      prompt,
      image_size: {
        width: opts.width ?? IMAGE_SIZE.width,
        height: opts.height ?? IMAGE_SIZE.height,
      },
      num_images: 1,
    },
    key
  );
  return mirrorToStorage(ctx, url);
}

export async function editImage(
  ctx: ActionCtx,
  model: string,
  imageUrl: string,
  instruction: string,
  opts: { width?: number; height?: number } = {}
): Promise<GenResult> {
  const key = falKey();
  if (!key) return mockResult(ctx, "edit", instruction);
  const url = await callFal(
    model,
    {
      prompt: instruction,
      image_urls: [imageUrl],
      image_size: {
        width: opts.width ?? IMAGE_SIZE.width,
        height: opts.height ?? IMAGE_SIZE.height,
      },
      num_images: 1,
    },
    key
  );
  return mirrorToStorage(ctx, url);
}
