import { mutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { v, ConvexError } from "convex/values";
import { generateCode, normalizeCode } from "../lib/codes";
import { generateKey } from "../lib/keys";
import { FAL_MODELS } from "../lib/fal";

export const createEvent = mutation({
  args: {
    title: v.string(),
    seedPrompt: v.optional(v.string()),
    styleSuffix: v.optional(v.string()),
    multiSubmit: v.boolean(),
    falEditModel: v.optional(v.string()),
    falT2iModel: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let code = generateCode();
    for (let i = 0; i < 10; i++) {
      const clash = await ctx.db
        .query("canvasEvents")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique();
      if (!clash) break;
      code = generateCode();
    }
    const hostKey = generateKey();
    const seedPrompt = args.seedPrompt?.trim() || undefined;
    const eventId = await ctx.db.insert("canvasEvents", {
      code,
      title: args.title.trim() || "Haiku Canvas",
      seedPrompt,
      styleSuffix: args.styleSuffix?.trim() || undefined,
      status: "open",
      falEditModel: args.falEditModel ?? FAL_MODELS.seedreamEdit,
      falT2iModel: args.falT2iModel ?? FAL_MODELS.seedreamT2i,
      multiSubmit: args.multiSubmit,
      hostKey,
      processing: false,
    });
    // Optional seed: a synthetic frame 0 generated via t2i (PRD §7.1).
    if (seedPrompt) {
      await ctx.db.insert("frames", {
        eventId,
        seq: -1,
        authorName: "(opening prompt)",
        haiku: seedPrompt,
        status: "queued",
        isAnchor: true,
        submittedAt: Date.now(),
      });
      await ctx.db.patch(eventId, { processing: true });
      await ctx.scheduler.runAfter(0, internal.canvas.generate.processNext, { eventId });
    }
    return { code, hostKey };
  },
});

export const setStatus = mutation({
  args: {
    code: v.string(),
    hostKey: v.string(),
    status: v.union(v.literal("open"), v.literal("paused"), v.literal("closed")),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    await ctx.db.patch(event._id, { status: args.status });
    // Resume re-schedules the worker chain if anything is waiting (PRD §7.4).
    if (args.status === "open" && !event.processing) {
      const queued = await ctx.db
        .query("frames")
        .withIndex("by_event_status", (q) => q.eq("eventId", event._id).eq("status", "queued"))
        .first();
      if (queued) {
        await ctx.db.patch(event._id, { processing: true });
        await ctx.scheduler.runAfter(0, internal.canvas.generate.processNext, {
          eventId: event._id,
        });
      }
    }
  },
});

// Drift escape hatch (PRD §7.2): the next frame generates fresh via t2i.
export const triggerAnchor = mutation({
  args: { code: v.string(), hostKey: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    await ctx.db.patch(event._id, { anchorNext: true });
  },
});
