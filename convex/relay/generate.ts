import { action, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { v, ConvexError } from "convex/values";
import { composeShotPrompt } from "./beats";
import { textToImage } from "../lib/fal";

// Atomically validates the regen cap and reserves the attempt BEFORE any fal
// call, so concurrent taps can never exceed maxRegens (PRD §6.6 cap
// criterion: when exhausted, no fal call is made).
export const beginGeneration = internalMutation({
  args: { shotId: v.id("shots"), groupKey: v.string(), prompt: v.string() },
  handler: async (ctx, args) => {
    const shot = await ctx.db.get(args.shotId);
    if (!shot || shot.groupKey !== args.groupKey) {
      throw new ConvexError("Not authorized.");
    }
    if (shot.status === "locked") {
      throw new ConvexError("This shot is locked — ask the host to reopen it.");
    }
    if (shot.status === "generating") {
      throw new ConvexError("Already generating — hang on.");
    }
    const event = await ctx.db.get(shot.eventId);
    if (!event) throw new ConvexError("Event not found.");
    if (event.status === "reveal") {
      throw new ConvexError("The reveal has started — no more generating.");
    }
    if (shot.regenCount >= event.maxRegens) {
      throw new ConvexError("Out of regens — lock your favorite!");
    }
    const prompt = args.prompt.trim();
    if (!prompt) throw new ConvexError("Describe your scene first.");
    await ctx.db.patch(args.shotId, {
      status: "generating",
      prompt,
      regenCount: shot.regenCount + 1,
    });
    return {
      fullPrompt: composeShotPrompt(event.stylePreset, event.characterDesc, prompt),
      model: event.falModel,
    };
  },
});

export const finishGeneration = internalMutation({
  args: {
    shotId: v.id("shots"),
    ok: v.boolean(),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const shot = await ctx.db.get(args.shotId);
    if (!shot) return;
    if (args.ok) {
      await ctx.db.patch(args.shotId, {
        status: "claimed",
        imageUrl: args.imageUrl,
        storageId: args.storageId,
      });
    } else {
      // Refund the reserved attempt — a model failure shouldn't cost a regen.
      await ctx.db.patch(args.shotId, {
        status: "claimed",
        regenCount: Math.max(0, shot.regenCount - 1),
      });
    }
  },
});

export const generateShot = action({
  args: { shotId: v.id("shots"), groupKey: v.string(), prompt: v.string() },
  handler: async (ctx, args) => {
    const job = await ctx.runMutation(internal.relay.generate.beginGeneration, args);
    try {
      const result = await textToImage(ctx, job.model, job.fullPrompt);
      await ctx.runMutation(internal.relay.generate.finishGeneration, {
        shotId: args.shotId,
        ok: true,
        imageUrl: result.url,
        storageId: result.storageId,
      });
      return { imageUrl: result.url };
    } catch (err) {
      await ctx.runMutation(internal.relay.generate.finishGeneration, {
        shotId: args.shotId,
        ok: false,
      });
      throw new ConvexError(
        "Generation failed — that one's on us, your regen was refunded. Try again."
      );
    }
  },
});
