import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { countUse } from "./limits";
import { getProfile, isAdmin, requireUser } from "./users";

/** Reports from this many different people hide a post until an admin looks. */
export const REPORTS_TO_HIDE = 3;

function clean(raw: string) {
  const text = raw.trim();
  if (text.length < 3 || text.length > 1000) throw new ConvexError("textLength");
  return text;
}

async function author(ctx: QueryCtx, userId: Id<"users">) {
  const profile = await getProfile(ctx, userId);
  const role = (await isAdmin(ctx, userId)) ? ("admin" as const) : (profile?.role ?? ("farmer" as const));
  return { name: profile?.name ?? "", role };
}

async function requireNamedUser(ctx: MutationCtx) {
  const userId = await requireUser(ctx);
  if (!(await getProfile(ctx, userId))) throw new ConvexError("needName");
  return userId;
}

async function visiblePost(ctx: MutationCtx, id: Id<"posts">) {
  const post = await ctx.db.get(id);
  if (!post || post.hidden) throw new ConvexError("gone");
  return post;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db
      .query("posts")
      .withIndex("by_hidden", (q) => q.eq("hidden", false))
      .order("desc")
      .take(50);
    return Promise.all(
      posts.map(async (post) => {
        const replies = await ctx.db
          .query("replies")
          .withIndex("by_post", (q) => q.eq("postId", post._id))
          .take(50);
        return {
          id: post._id as string,
          text: post.text,
          at: post._creationTime,
          author: await author(ctx, post.userId),
          replies: await Promise.all(
            replies.map(async (r) => ({
              id: r._id as string,
              text: r.text,
              at: r._creationTime,
              author: await author(ctx, r.userId),
            })),
          ),
        };
      }),
    );
  },
});

export const addPost = mutation({
  args: { text: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireNamedUser(ctx);
    const text = clean(args.text);
    await countUse(ctx, userId, "post");
    await ctx.db.insert("posts", { userId, text, reports: 0, hidden: false });
  },
});

export const addReply = mutation({
  args: { postId: v.id("posts"), text: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireNamedUser(ctx);
    const text = clean(args.text);
    await visiblePost(ctx, args.postId);
    await countUse(ctx, userId, "reply");
    await ctx.db.insert("replies", { postId: args.postId, userId, text });
  },
});

export const report = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, { postId }) => {
    const userId = await requireUser(ctx);
    const post = await visiblePost(ctx, postId);
    const already = await ctx.db
      .query("reports")
      .withIndex("by_post_user", (q) => q.eq("postId", postId).eq("userId", userId))
      .unique();
    if (already) return;
    await ctx.db.insert("reports", { postId, userId });
    const reports = post.reports + 1;
    await ctx.db.patch(postId, { reports, hidden: reports >= REPORTS_TO_HIDE });
  },
});
