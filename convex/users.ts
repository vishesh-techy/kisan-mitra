import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";

export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("signIn");
  return userId;
}

export const getProfile = (ctx: QueryCtx | MutationCtx, userId: Id<"users">) =>
  ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();

/** Admins are the verified email addresses listed in ADMIN_EMAILS. */
export async function isAdmin(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const user = await ctx.db.get(userId);
  const admins = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim());
  return Boolean(user?.email && user.emailVerificationTime && admins.includes(user.email.toLowerCase()));
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await requireUser(ctx);
  if (!(await isAdmin(ctx, userId))) throw new ConvexError("notAllowed");
  return userId;
}

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const profile = await getProfile(ctx, userId);
    const admin = await isAdmin(ctx, userId);
    return { name: profile?.name ?? "", role: admin ? ("admin" as const) : (profile?.role ?? "farmer") };
  },
});

export const setName = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const name = args.name.trim();
    if (name.length < 2 || name.length > 40) throw new ConvexError("nameLength");
    const profile = await getProfile(ctx, userId);
    if (profile) await ctx.db.patch(profile._id, { name });
    else await ctx.db.insert("profiles", { userId, name, role: "farmer" });
  },
});

/** Delete the signed-in person's account and everything they wrote. */
export const deleteMe = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    const posts = await ctx.db.query("posts").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    for (const post of posts) {
      const replies = await ctx.db.query("replies").withIndex("by_post", (q) => q.eq("postId", post._id)).collect();
      const reports = await ctx.db.query("reports").withIndex("by_post_user", (q) => q.eq("postId", post._id)).collect();
      for (const row of [...replies, ...reports, post]) await ctx.db.delete(row._id);
    }
    const own = [
      ...(await ctx.db.query("replies").withIndex("by_user", (q) => q.eq("userId", userId)).collect()),
      ...(await ctx.db.query("reports").withIndex("by_user", (q) => q.eq("userId", userId)).collect()),
      ...(await ctx.db.query("usage").withIndex("by_user_day_kind", (q) => q.eq("userId", userId)).collect()),
      ...(await ctx.db.query("profiles").withIndex("by_user", (q) => q.eq("userId", userId)).collect()),
    ];
    for (const row of own) await ctx.db.delete(row._id);

    const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).collect();
    for (const session of sessions) {
      const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", session._id)).collect();
      for (const row of [...tokens, session]) await ctx.db.delete(row._id);
    }
    const accounts = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", userId)).collect();
    for (const account of accounts) {
      const codes = await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", account._id)).collect();
      for (const row of [...codes, account]) await ctx.db.delete(row._id);
    }
    await ctx.db.delete(userId);
  },
});
