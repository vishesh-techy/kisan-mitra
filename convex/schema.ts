import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const role = v.union(v.literal("farmer"), v.literal("officer"), v.literal("admin"));

export default defineSchema({
  ...authTables,

  /** Public details, kept apart from the email address in `users`. */
  profiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    role,
  }).index("by_user", ["userId"]),

  posts: defineTable({
    userId: v.id("users"),
    text: v.string(),
    reports: v.number(),
    hidden: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_hidden", ["hidden"])
    .index("by_reports", ["reports"]),

  replies: defineTable({
    postId: v.id("posts"),
    userId: v.id("users"),
    text: v.string(),
  })
    .index("by_post", ["postId"])
    .index("by_user", ["userId"]),

  reports: defineTable({ postId: v.id("posts"), userId: v.id("users") })
    .index("by_post_user", ["postId", "userId"])
    .index("by_user", ["userId"]),

  /** Daily counters behind the limits in limits.ts. */
  usage: defineTable({
    userId: v.id("users"),
    day: v.string(),
    kind: v.string(),
    count: v.number(),
  })
    .index("by_user_day_kind", ["userId", "day", "kind"])
    .index("by_day", ["day"]),
});
