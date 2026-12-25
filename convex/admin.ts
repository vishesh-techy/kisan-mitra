import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { today } from "./limits";
import { getProfile, requireAdmin } from "./users";

const CAP = 1000; // keeps the dashboard query cheap; the UI shows "1000+"

export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const people = await ctx.db.query("profiles").take(CAP);
    const posts = await ctx.db.query("posts").take(CAP);
    const usage = await ctx.db
      .query("usage")
      .withIndex("by_day", (q) => q.eq("day", today()))
      .take(CAP);
    const reported = await ctx.db
      .query("posts")
      .withIndex("by_reports", (q) => q.gt("reports", 0))
      .order("desc")
      .take(50);
    const total = (kind: string) =>
      usage.filter((u) => u.kind === kind).reduce((sum, u) => sum + u.count, 0);
    return {
      people: people.length,
      posts: posts.length,
      questionsToday: total("ask"),
      photosToday: total("diagnose"),
      reported: reported.map((p) => ({
        id: p._id as string,
        text: p.text,
        reports: p.reports,
        hidden: p.hidden,
      })),
    };
  },
});

/** Hide a reported post, or clear its reports and show it again. */
export const moderate = mutation({
  args: { postId: v.id("posts"), hide: v.boolean() },
  handler: async (ctx, { postId, hide }) => {
    await requireAdmin(ctx);
    if (!(await ctx.db.get(postId))) throw new ConvexError("gone");
    if (hide) return ctx.db.patch(postId, { hidden: true });
    const reports = await ctx.db
      .query("reports")
      .withIndex("by_post_user", (q) => q.eq("postId", postId))
      .collect();
    for (const row of reports) await ctx.db.delete(row._id);
    await ctx.db.patch(postId, { hidden: false, reports: 0 });
  },
});

/** Mark someone as an extension officer, or back to farmer. */
export const setOfficer = mutation({
  args: { email: v.string(), officer: v.boolean() },
  handler: async (ctx, { email, officer }) => {
    await requireAdmin(ctx);
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email.trim()))
      .first();
    const profile = user && (await getProfile(ctx, user._id));
    if (!profile) throw new ConvexError("noSuchUser");
    await ctx.db.patch(profile._id, { role: officer ? "officer" : "farmer" });
  },
});
