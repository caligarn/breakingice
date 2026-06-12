import { internalAction, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { v } from "convex/values";
import { editImage, textToImage } from "../lib/fal";
import { composeEditInstruction, composeT2iPrompt } from "./prompts";

// The serialized FIFO queue (PRD §7.4). Exactly one worker chain runs per
// event: the `processing` flag only flips inside transactional mutations, and
// each processNext invocation handles one frame then re-schedules itself.

// Transactionally pick the next job (or shut the chain down). Everything that
// decides "what happens next" lives here so races are impossible.
export const takeNext = internalMutation({
  args: { eventId: v.id("canvasEvents") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (!event) return null;
    if (event.status !== "open") {
      // Paused/closed → park the chain; resume re-schedules (events.setStatus).
      await ctx.db.patch(args.eventId, { processing: false });
      return null;
    }
    const next = await ctx.db
      .query("frames")
      .withIndex("by_event_status", (q) => q.eq("eventId", args.eventId).eq("status", "queued"))
      .order("asc") // oldest first: index range + _creationTime
      .first();
    if (!next) {
      await ctx.db.patch(args.eventId, { processing: false });
      return null;
    }

    // Host-triggered anchor reset applies to this frame, then clears.
    let isAnchor = next.isAnchor;
    if (event.anchorNext) {
      isAnchor = true;
      await ctx.db.patch(next._id, { isAnchor: true });
      await ctx.db.patch(args.eventId, { anchorNext: false });
    }

    // The edit input is always the CURRENT chain head: highest-seq done frame.
    const head = await ctx.db
      .query("frames")
      .withIndex("by_event_seq", (q) => q.eq("eventId", args.eventId))
      .order("desc")
      .first();
    const baseImageUrl =
      head && head.status === "done" && head.imageUrl ? head.imageUrl : null;

    await ctx.db.patch(next._id, { status: "generating" });
    return {
      frameId: next._id,
      haiku: next.haiku,
      useT2i: isAnchor || baseImageUrl === null,
      baseImageUrl,
      editModel: event.falEditModel,
      t2iModel: event.falT2iModel,
      styleSuffix: event.styleSuffix,
    };
  },
});

export const completeFrame = internalMutation({
  args: {
    frameId: v.id("frames"),
    imageUrl: v.string(),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const frame = await ctx.db.get(args.frameId);
    if (!frame) return;
    // seq assigned at completion so failed frames never leave holes (PRD §7.4).
    const head = await ctx.db
      .query("frames")
      .withIndex("by_event_seq", (q) => q.eq("eventId", frame.eventId))
      .order("desc")
      .first();
    const nextSeq = head && head.seq >= 0 ? head.seq + 1 : 0;
    await ctx.db.patch(args.frameId, {
      status: "done",
      seq: nextSeq,
      imageUrl: args.imageUrl,
      storageId: args.storageId,
    });
  },
});

export const failFrame = internalMutation({
  args: { frameId: v.id("frames") },
  handler: async (ctx, args) => {
    const frame = await ctx.db.get(args.frameId);
    if (!frame) return;
    await ctx.db.patch(args.frameId, { status: "failed" });
  },
});

export const processNext = internalAction({
  args: { eventId: v.id("canvasEvents") },
  handler: async (ctx, args) => {
    const job = await ctx.runMutation(internal.canvas.generate.takeNext, {
      eventId: args.eventId,
    });
    if (!job) return; // chain parked: empty queue, paused, or closed

    try {
      // fal wrapper retries once internally; a second failure lands here and
      // the frame is marked failed while the chain continues (PRD §7.7).
      const result = job.useT2i
        ? await textToImage(ctx, job.t2iModel, composeT2iPrompt(job.haiku, job.styleSuffix))
        : await editImage(
            ctx,
            job.editModel,
            job.baseImageUrl!,
            composeEditInstruction(job.haiku, job.styleSuffix)
          );
      await ctx.runMutation(internal.canvas.generate.completeFrame, {
        frameId: job.frameId,
        imageUrl: result.url,
        storageId: result.storageId,
      });
    } catch {
      await ctx.runMutation(internal.canvas.generate.failFrame, {
        frameId: job.frameId,
      });
    }

    // Strictly serial: only after this frame settles does the next begin.
    await ctx.scheduler.runAfter(0, internal.canvas.generate.processNext, {
      eventId: args.eventId,
    });
  },
});
