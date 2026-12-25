import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { requireUser } from "./users";

/** Uses per person per day. AI calls cost money, so keep these bounded. */
export const DAILY_LIMITS = { ask: 40, diagnose: 10, post: 10, reply: 40 };
export type Kind = keyof typeof DAILY_LIMITS;

export const today = () => new Date().toISOString().slice(0, 10);

export async function countUse(ctx: MutationCtx, userId: Id<"users">, kind: Kind) {
  const day = today();
  const row = await ctx.db
    .query("usage")
    .withIndex("by_user_day_kind", (q) => q.eq("userId", userId).eq("day", day).eq("kind", kind))
    .unique();
  if (row && row.count >= DAILY_LIMITS[kind]) throw new ConvexError("limit");
  if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
  else await ctx.db.insert("usage", { userId, day, kind, count: 1 });
}

/** Lets an action check sign-in and count the call in one step. */
export const useAi = internalMutation({
  args: { kind: v.union(v.literal("ask"), v.literal("diagnose")) },
  handler: async (ctx, { kind }) => {
    await countUse(ctx, await requireUser(ctx), kind);
  },
});
