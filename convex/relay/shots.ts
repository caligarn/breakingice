import { mutation, query } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import { normalizeCode } from "../lib/codes";
import { generateKey } from "../lib/keys";
import { nextBeat } from "./beats";

// Transactional claim: Convex mutations are serializable, so concurrent
// claims of the same lowest-open slot conflict and retry — exactly one wins
// per slot (PRD §6.6 claiming criterion).
export const claimShot = mutation({
  args: { code: v.string(), groupName: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event) throw new ConvexError("Event not found — check the code.");
    if (event.status === "reveal") {
      throw new ConvexError("This event is already in reveal mode.");
    }
    const groupName = args.groupName.trim();
    if (!groupName) throw new ConvexError("Give your group a name first.");
    const open = await ctx.db
      .query("shots")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
    const slot = open
      .filter((s) => s.status === "open")
      .sort((a, b) => a.arcOrder - b.arcOrder)[0];
    if (!slot) return { full: true as const };
    const groupKey = generateKey();
    await ctx.db.patch(slot._id, {
      status: "claimed",
      groupName,
      groupKey,
    });
    return { full: false as const, shotId: slot._id, groupKey };
  },
});

export const addBeat = mutation({
  args: { code: v.string(), hostKey: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    const shots = await ctx.db
      .query("shots")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
    const slot = nextBeat(shots.map((s) => s.arcOrder));
    await ctx.db.insert("shots", {
      eventId: event._id,
      arcOrder: slot.arcOrder,
      beatName: slot.beatName,
      beatGuidance: slot.beatGuidance,
      status: "open",
      regenCount: 0,
    });
    return { beatName: slot.beatName };
  },
});

export const lockShot = mutation({
  args: { shotId: v.id("shots"), groupKey: v.string() },
  handler: async (ctx, args) => {
    const shot = await ctx.db.get(args.shotId);
    if (!shot || shot.groupKey !== args.groupKey) {
      throw new ConvexError("Not authorized.");
    }
    if (shot.status === "locked") return;
    if (!shot.imageUrl) {
      throw new ConvexError("Generate a frame before locking.");
    }
    if (shot.status === "generating") {
      throw new ConvexError("Wait for the current generation to finish.");
    }
    await ctx.db.patch(args.shotId, { status: "locked" });
  },
});

// Mistake recovery: host can reopen a locked shot for its group.
export const reopenShot = mutation({
  args: { shotId: v.id("shots"), hostKey: v.string() },
  handler: async (ctx, args) => {
    const shot = await ctx.db.get(args.shotId);
    if (!shot) throw new ConvexError("Shot not found.");
    const event = await ctx.db.get(shot.eventId);
    if (!event || event.hostKey !== args.hostKey) {
      throw new ConvexError("Not authorized.");
    }
    await ctx.db.patch(args.shotId, {
      status: shot.groupKey ? "claimed" : "open",
    });
  },
});

// Blindness: a group can only ever read its OWN shot, keyed by groupKey.
export const getMyShot = query({
  args: { shotId: v.id("shots"), groupKey: v.string() },
  handler: async (ctx, args) => {
    const shot = await ctx.db.get(args.shotId);
    if (!shot || shot.groupKey !== args.groupKey) return null;
    const event = await ctx.db.get(shot.eventId);
    if (!event) return null;
    return {
      shotId: shot._id,
      beatName: shot.beatName,
      beatGuidance: shot.beatGuidance,
      groupName: shot.groupName,
      prompt: shot.prompt,
      status: shot.status,
      imageUrl: shot.imageUrl,
      regenCount: shot.regenCount,
      maxRegens: event.maxRegens,
      characterDesc: event.characterDesc,
      stylePreset: event.stylePreset,
      eventStatus: event.status,
      eventTitle: event.title,
      eventCode: event.code,
    };
  },
});

export const getHostView = query({
  args: { code: v.string(), hostKey: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event || event.hostKey !== args.hostKey) return null;
    const shots = await ctx.db
      .query("shots")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
    return {
      event: {
        code: event.code,
        title: event.title,
        status: event.status,
        characterDesc: event.characterDesc,
        stylePreset: event.stylePreset,
        maxRegens: event.maxRegens,
      },
      shots: shots
        .sort((a, b) => a.arcOrder - b.arcOrder)
        .map((s) => ({
          shotId: s._id,
          arcOrder: s.arcOrder,
          beatName: s.beatName,
          groupName: s.groupName,
          status: s.status,
          imageUrl: s.imageUrl,
          regenCount: s.regenCount,
        })),
    };
  },
});

// The reveal is public, but returns NOTHING until the host flips the event
// to reveal status (PRD §6.6 blindness criterion).
export const getReveal = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", normalizeCode(args.code)))
      .unique();
    if (!event) return null;
    if (event.status !== "reveal") {
      return { title: event.title, status: event.status, shots: [] };
    }
    const shots = await ctx.db
      .query("shots")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
    return {
      title: event.title,
      status: event.status,
      shots: shots
        .filter((s) => s.status === "locked" && s.imageUrl)
        .sort((a, b) => a.arcOrder - b.arcOrder)
        .map((s) => ({
          shotId: s._id,
          arcOrder: s.arcOrder,
          beatName: s.beatName,
          groupName: s.groupName,
          imageUrl: s.imageUrl,
        })),
    };
  },
});
