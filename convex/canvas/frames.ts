import { mutation, query } from "../_generated/server";
import { internal } from "../_generated/api";
import { v, ConvexError } from "convex/values";
import { normalizeCode } from "../lib/codes";
import { validateHaiku } from "./prompts";

export const submitHaiku = mutation({
  args: { code: v.string(), authorName: v.string(), haiku: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event) throw new ConvexError("Event not found — check the code.");
    if (event.status === "closed") {
      throw new ConvexError("This canvas is closed.");
    }
    const authorName = args.authorName.trim();
    if (!authorName) throw new ConvexError("Tell us your name first.");
    const check = validateHaiku(args.haiku);
    if (!check.ok) throw new ConvexError(check.error);

    if (!event.multiSubmit) {
      const all = await ctx.db
        .query("frames")
        .withIndex("by_event_seq", (q) => q.eq("eventId", event._id))
        .collect();
      const mine = all.find(
        (f) =>
          f.status !== "removed" &&
          f.authorName.toLowerCase() === authorName.toLowerCase()
      );
      if (mine) {
        throw new ConvexError(
          "One haiku per person on this canvas — yours is already in the chain."
        );
      }
    }

    const frameId = await ctx.db.insert("frames", {
      eventId: event._id,
      seq: -1, // assigned at completion so failures never leave holes
      authorName,
      haiku: check.haiku,
      status: "queued",
      isAnchor: false,
      submittedAt: Date.now(),
    });

    const queued = await ctx.db
      .query("frames")
      .withIndex("by_event_status", (q) => q.eq("eventId", event._id).eq("status", "queued"))
      .collect();
    const generating = await ctx.db
      .query("frames")
      .withIndex("by_event_status", (q) =>
        q.eq("eventId", event._id).eq("status", "generating")
      )
      .first();
    const queuePosition = queued.length + (generating ? 1 : 0);

    // Single-flight kick-off: the processing flag flips inside this
    // transaction, so simultaneous submits schedule exactly one chain.
    if (event.status === "open" && !event.processing) {
      await ctx.db.patch(event._id, { processing: true });
      await ctx.scheduler.runAfter(0, internal.canvas.generate.processNext, {
        eventId: event._id,
      });
    }
    return { frameId, queuePosition };
  },
});

export const removeFrame = mutation({
  args: { frameId: v.id("frames"), hostKey: v.string() },
  handler: async (ctx, args) => {
    const frame = await ctx.db.get(args.frameId);
    if (!frame) throw new ConvexError("Frame not found.");
    const event = await ctx.db.get(frame.eventId);
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    if (frame.status !== "queued") {
      throw new ConvexError("Only queued frames can be removed.");
    }
    await ctx.db.patch(args.frameId, { status: "removed" });
  },
});

// PUBLIC — no blindness in this game; the whole room watches everything.
export const getCanvas = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event) return null;
    const all = await ctx.db
      .query("frames")
      .withIndex("by_event_seq", (q) => q.eq("eventId", event._id))
      .collect();
    const done = all
      .filter((f) => f.status === "done")
      .sort((a, b) => a.seq - b.seq)
      .map((f) => ({
        frameId: f._id,
        seq: f.seq,
        authorName: f.authorName,
        haiku: f.haiku,
        imageUrl: f.imageUrl,
        isAnchor: f.isAnchor,
      }));
    const generating = all.find((f) => f.status === "generating");
    return {
      code: event.code,
      title: event.title,
      status: event.status,
      multiSubmit: event.multiSubmit,
      frames: done,
      queueDepth: all.filter((f) => f.status === "queued").length,
      nowPainting: generating
        ? { authorName: generating.authorName, haiku: generating.haiku }
        : null,
    };
  },
});

export const getMyFrame = query({
  args: { frameId: v.id("frames") },
  handler: async (ctx, args) => {
    const frame = await ctx.db.get(args.frameId);
    if (!frame) return null;
    let queuePosition: number | null = null;
    if (frame.status === "queued") {
      const queued = await ctx.db
        .query("frames")
        .withIndex("by_event_status", (q) =>
          q.eq("eventId", frame.eventId).eq("status", "queued")
        )
        .collect();
      const ahead = queued.filter((f) => f._creationTime < frame._creationTime).length;
      const generating = await ctx.db
        .query("frames")
        .withIndex("by_event_status", (q) =>
          q.eq("eventId", frame.eventId).eq("status", "generating")
        )
        .first();
      queuePosition = ahead + (generating ? 1 : 0) + 1;
    }
    return {
      frameId: frame._id,
      status: frame.status,
      seq: frame.seq,
      authorName: frame.authorName,
      haiku: frame.haiku,
      imageUrl: frame.imageUrl,
      queuePosition,
    };
  },
});

export const getHostView = query({
  args: { code: v.string(), hostKey: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) return null;
    const all = await ctx.db
      .query("frames")
      .withIndex("by_event_seq", (q) => q.eq("eventId", event._id))
      .collect();
    const byCreation = [...all].sort((a, b) => a._creationTime - b._creationTime);
    return {
      event: {
        code: event.code,
        title: event.title,
        status: event.status,
        multiSubmit: event.multiSubmit,
        anchorNext: event.anchorNext ?? false,
        processing: event.processing,
      },
      queue: byCreation
        .filter((f) => f.status === "queued")
        .map((f) => ({ frameId: f._id, authorName: f.authorName, haiku: f.haiku })),
      generating: byCreation.find((f) => f.status === "generating")
        ? {
            authorName: byCreation.find((f) => f.status === "generating")!.authorName,
            haiku: byCreation.find((f) => f.status === "generating")!.haiku,
          }
        : null,
      doneCount: all.filter((f) => f.status === "done").length,
      failedCount: all.filter((f) => f.status === "failed").length,
    };
  },
});
