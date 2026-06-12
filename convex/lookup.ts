import { query } from "./_generated/server";
import { v } from "convex/values";
import { normalizeCode } from "./lib/codes";

// Landing-page helper: a join code resolves to whichever game owns it.
export const byCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const code = normalizeCode(args.code);
    const relay = await ctx.db
      .query("relayEvents")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (relay) return { game: "relay" as const, code };
    const canvas = await ctx.db
      .query("canvasEvents")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (canvas) return { game: "canvas" as const, code };
    return null;
  },
});
