import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ── Storyboard Relay ──────────────────────────────────────────
  relayEvents: defineTable({
    code: v.string(),
    title: v.string(),
    characterDesc: v.string(),
    stylePreset: v.string(), // default 'pencil sketch storyboard'
    status: v.union(v.literal("lobby"), v.literal("active"), v.literal("reveal")),
    maxRegens: v.number(), // default 3
    falModel: v.string(), // default flux schnell
    hostKey: v.string(),
  }).index("by_code", ["code"]),

  shots: defineTable({
    eventId: v.id("relayEvents"),
    arcOrder: v.number(), // 1–12; sub-shots e.g. 8.1, 8.2
    beatName: v.string(),
    beatGuidance: v.string(),
    groupName: v.optional(v.string()),
    groupKey: v.optional(v.string()),
    prompt: v.optional(v.string()),
    status: v.union(
      v.literal("open"),
      v.literal("claimed"),
      v.literal("generating"),
      v.literal("locked")
    ),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    regenCount: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_event_order", ["eventId", "arcOrder"]),

  // ── Haiku Canvas ──────────────────────────────────────────────
  canvasEvents: defineTable({
    code: v.string(),
    title: v.string(),
    seedPrompt: v.optional(v.string()),
    styleSuffix: v.optional(v.string()),
    status: v.union(v.literal("open"), v.literal("paused"), v.literal("closed")),
    falEditModel: v.string(), // default Seedream edit
    falT2iModel: v.string(), // seed / anchor frames
    multiSubmit: v.boolean(), // default false
    hostKey: v.string(),
    processing: v.boolean(), // single-flight queue lock
    anchorNext: v.optional(v.boolean()), // host-triggered: next frame uses t2i
  }).index("by_code", ["code"]),

  frames: defineTable({
    eventId: v.id("canvasEvents"),
    seq: v.number(), // chain position; -1 until completion
    authorName: v.string(),
    haiku: v.string(), // 3 lines, newline-separated
    status: v.union(
      v.literal("queued"),
      v.literal("generating"),
      v.literal("done"),
      v.literal("failed"),
      v.literal("removed")
    ),
    isAnchor: v.boolean(), // true → t2i instead of edit
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    submittedAt: v.number(),
  })
    .index("by_event_seq", ["eventId", "seq"])
    .index("by_event_status", ["eventId", "status"]),
});
