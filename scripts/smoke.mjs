// End-to-end smoke test against a deployed Convex backend.
//   node scripts/smoke.mjs https://<deployment>.convex.cloud
// Exercises both games for real: relay claim → generate → lock (verifies the
// flux endpoint + storage mirroring + regen accounting) and a 3-haiku canvas
// chain (verifies seedream edit/t2i + strict queue serialization).
// With FAL_KEY set on the deployment this costs roughly $0.10; without it,
// mock mode makes it free.
import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";

const url = process.argv[2] || process.env.CONVEX_URL;
if (!url) {
  console.error("usage: node scripts/smoke.mjs <convex-deployment-url>");
  process.exit(1);
}
const client = new ConvexHttpClient(url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log("smoke-testing", url);

// ── Storyboard Relay ─────────────────────────────────────────────
const ev = await client.mutation(anyApi.relay.events.createEvent, {
  title: "smoke: relay",
  groupCount: 3,
});
console.log("relay event created:", ev.code);

const claim = await client.mutation(anyApi.relay.shots.claimShot, {
  code: ev.code,
  groupName: "Smoke Crew",
});
if (claim.full) throw new Error("claim returned full on a fresh event");
console.log("claimed shot:", claim.shotId);

const gen = await client.action(anyApi.relay.generate.generateShot, {
  shotId: claim.shotId,
  groupKey: claim.groupKey,
  prompt: "the bunny calmly inspects a glowing CI pipeline at dawn",
});
if (!gen.imageUrl || !gen.imageUrl.startsWith("https://")) {
  throw new Error("relay generation returned no image url");
}
console.log("relay generation OK:", gen.imageUrl.slice(0, 64) + "…");

await client.mutation(anyApi.relay.shots.lockShot, {
  shotId: claim.shotId,
  groupKey: claim.groupKey,
});
console.log("relay lock OK");

// ── Haiku Canvas ─────────────────────────────────────────────────
const cv = await client.mutation(anyApi.canvas.events.createEvent, {
  title: "smoke: canvas",
  multiSubmit: true,
});
console.log("canvas event created:", cv.code);

const haikus = [
  ["first light on the snow", "a single crow tests the wind", "the pipeline wakes up"],
  ["green checks in a row", "merge button warm as spring sun", "we ship before lunch"],
  ["logs scroll like soft rain", "somewhere a queue drains to nil", "the canvas breathes out"],
];
for (let i = 0; i < haikus.length; i++) {
  const r = await client.mutation(anyApi.canvas.frames.submitHaiku, {
    code: cv.code,
    authorName: `Smoke ${i + 1}`,
    haiku: haikus[i].join("\n"),
  });
  console.log(`haiku ${i + 1} queued at position ${r.queuePosition}`);
}

console.log("waiting for the serialized chain to complete…");
const deadline = Date.now() + 240_000;
let frames = [];
while (Date.now() < deadline) {
  const canvas = await client.query(anyApi.canvas.frames.getCanvas, { code: cv.code });
  frames = canvas.frames;
  if (frames.length >= 3) break;
  await sleep(4000);
}
if (frames.length < 3) {
  throw new Error(`only ${frames.length}/3 canvas frames completed in time`);
}
const seqs = frames.map((f) => f.seq);
if (!seqs.every((s, i) => s === i)) {
  throw new Error("canvas seq order broken: " + seqs.join(","));
}
if (!frames.every((f) => f.imageUrl)) {
  throw new Error("a completed canvas frame is missing its image url");
}
console.log("canvas chain OK — seqs:", seqs.join(","));
console.log("SMOKE PASSED");
