import { mutation, query } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import { generateCode, normalizeCode } from "../lib/codes";
import { generateKey } from "../lib/keys";
import {
  selectBeats,
  DEFAULT_CHARACTER,
  DEFAULT_STYLE,
  MAX_GROUPS,
  MIN_GROUPS,
} from "./beats";
import { FAL_MODELS } from "../lib/fal";

export const createEvent = mutation({
  args: {
    title: v.string(),
    groupCount: v.number(),
    characterDesc: v.optional(v.string()),
    stylePreset: v.optional(v.string()),
    falModel: v.optional(v.string()),
    maxRegens: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (args.groupCount < MIN_GROUPS || args.groupCount > MAX_GROUPS) {
      throw new ConvexError(`Group count must be between ${MIN_GROUPS} and ${MAX_GROUPS}.`);
    }
    let code = generateCode();
    for (let i = 0; i < 10; i++) {
      const clash = await ctx.db
        .query("relayEvents")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique();
      if (!clash) break;
      code = generateCode();
    }
    const hostKey = generateKey();
    const eventId = await ctx.db.insert("relayEvents", {
      code,
      title: args.title.trim() || "Storyboard Relay",
      characterDesc: (args.characterDesc ?? "").trim() || DEFAULT_CHARACTER,
      stylePreset: args.stylePreset ?? DEFAULT_STYLE,
      status: "active",
      maxRegens: args.maxRegens ?? 3,
      falModel: args.falModel ?? FAL_MODELS.zImageTurbo,
      hostKey,
    });
    for (const slot of selectBeats(args.groupCount)) {
      await ctx.db.insert("shots", {
        eventId,
        arcOrder: slot.arcOrder,
        beatName: slot.beatName,
        beatGuidance: slot.beatGuidance,
        status: "open",
        regenCount: 0,
      });
    }
    return { code, hostKey };
  },
});

export const startReveal = mutation({
  args: { code: v.string(), hostKey: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    await ctx.db.patch(event._id, { status: "reveal" });
  },
});

// Public metadata only — never shots (blindness, PRD §6.6).
export const getEvent = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event) return null;
    const shots = await ctx.db
      .query("shots")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
    return {
      code: event.code,
      title: event.title,
      characterDesc: event.characterDesc,
      stylePreset: event.stylePreset,
      status: event.status,
      openSlots: shots.filter((s) => s.status === "open").length,
      totalSlots: shots.length,
      lockedSlots: shots.filter((s) => s.status === "locked").length,
    };
  },
});
