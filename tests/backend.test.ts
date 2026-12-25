import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { DAILY_LIMITS } from "../convex/limits";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
type Backend = ReturnType<typeof setup>;

async function signUp(t: Backend, email: string, name?: string) {
  const { userId, sessionId } = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { email, emailVerificationTime: Date.now() });
    await ctx.db.insert("authAccounts", { userId, provider: "email-code", providerAccountId: email });
    const sessionId = await ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 1e9 });
    return { userId, sessionId };
  });
  const user = t.withIdentity({ subject: `${userId}|${sessionId}` });
  if (name) await user.mutation(api.users.setName, { name });
  return user;
}

const error = (data: string) => expect.objectContaining({ data });
type PostId = Id<"posts">;

beforeEach(() => vi.stubEnv("ADMIN_EMAILS", "admin@example.org"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("community", () => {
  it("lets anyone read but only named members write", async () => {
    const t = setup();
    await expect(t.mutation(api.community.addPost, { text: "Hello" })).rejects.toEqual(error("signIn"));
    const nameless = await signUp(t, "a@example.org");
    await expect(nameless.mutation(api.community.addPost, { text: "Hello" })).rejects.toEqual(error("needName"));

    const asha = await signUp(t, "asha@example.org", "Asha");
    await asha.mutation(api.community.addPost, { text: "  When to sow gram?  " });
    const [post] = await t.query(api.community.list);
    expect(post).toMatchObject({ text: "When to sow gram?", author: { name: "Asha", role: "farmer" } });
    expect(JSON.stringify(post)).not.toContain("asha@example.org");
  });

  it("hides a post after three different people report it, until an admin restores it", async () => {
    const t = setup();
    const author = await signUp(t, "author@example.org", "Author");
    await author.mutation(api.community.addPost, { text: "Buy my miracle spray" });
    const postId = (await t.query(api.community.list))[0].id as PostId;

    const first = await signUp(t, "r0@example.org");
    for (let i = 0; i < 3; i++) await first.mutation(api.community.report, { postId });
    expect(await t.query(api.community.list)).toHaveLength(1); // one person counts once

    for (const n of [1, 2]) await (await signUp(t, `r${n}@example.org`)).mutation(api.community.report, { postId });
    expect(await t.query(api.community.list)).toHaveLength(0);

    await expect(author.mutation(api.admin.moderate, { postId, hide: false })).rejects.toEqual(error("notAllowed"));
    const admin = await signUp(t, "admin@example.org");
    expect((await admin.query(api.admin.overview)).reported).toMatchObject([{ reports: 3, hidden: true }]);
    await admin.mutation(api.admin.moderate, { postId, hide: false });
    expect(await t.query(api.community.list)).toHaveLength(1);
  });

  it("limits posts per day", async () => {
    const t = setup();
    const user = await signUp(t, "a@example.org", "Asha");
    for (let i = 0; i < DAILY_LIMITS.post; i++) await user.mutation(api.community.addPost, { text: `Post ${i}` });
    await expect(user.mutation(api.community.addPost, { text: "One more" })).rejects.toEqual(error("limit"));
  });
});

describe("accounts", () => {
  it("keeps admin data from everyone else", async () => {
    const t = setup();
    await expect(t.query(api.admin.overview)).rejects.toEqual(error("signIn"));
    const farmer = await signUp(t, "f@example.org", "Farmer");
    await expect(farmer.query(api.admin.overview)).rejects.toEqual(error("notAllowed"));
  });

  it("lets an admin appoint an extension officer", async () => {
    const t = setup();
    const officer = await signUp(t, "officer@example.org", "Officer");
    const admin = await signUp(t, "admin@example.org");
    await admin.mutation(api.admin.setOfficer, { email: "officer@example.org", officer: true });
    expect(await officer.query(api.users.me)).toEqual({ name: "Officer", role: "officer" });
  });

  it("deletes everything about a person and nothing about others", async () => {
    const t = setup();
    const asha = await signUp(t, "asha@example.org", "Asha");
    const ravi = await signUp(t, "ravi@example.org", "Ravi");
    await asha.mutation(api.community.addPost, { text: "From Asha" });
    await ravi.mutation(api.community.addPost, { text: "From Ravi" });
    for (const post of await t.query(api.community.list)) {
      await asha.mutation(api.community.addReply, { postId: post.id as PostId, text: "Reply by Asha" });
      await ravi.mutation(api.community.addReply, { postId: post.id as PostId, text: "Reply by Ravi" });
      await asha.mutation(api.community.report, { postId: post.id as PostId });
    }
    await asha.mutation(api.users.deleteMe);

    const left = await t.run(async (ctx) => {
      const tables = ["users", "authAccounts", "authSessions", "profiles", "posts", "replies", "reports"] as const;
      return Object.fromEntries(
        await Promise.all(tables.map(async (name) => [name, (await ctx.db.query(name).collect()).length])),
      );
    });
    expect(left).toEqual({ users: 1, authAccounts: 1, authSessions: 1, profiles: 1, posts: 1, replies: 1, reports: 0 });
  });
});

describe("AI advisor", () => {
  const question = { lang: "hi" as const, context: "", messages: [{ role: "user" as const, content: "When to sow?" }] };
  const reply = (text: string) => Response.json({ content: [{ type: "text", text }] });

  it("needs a key and a signed-in user before calling the AI", async () => {
    const t = setup();
    const call = vi.fn();
    vi.stubGlobal("fetch", call);
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(t.action(api.advisor.ask, question)).rejects.toEqual(error("aiOff"));
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    await expect(t.action(api.advisor.ask, question)).rejects.toEqual(error("signIn"));
    expect(call).not.toHaveBeenCalled();
  });

  it("sends the language rule and returns the text", async () => {
    const t = setup();
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    const call = vi.fn(async (_url: string, _init: RequestInit) => reply("Sow in November."));
    vi.stubGlobal("fetch", call);
    const user = await signUp(t, "a@example.org");
    expect(await user.action(api.advisor.ask, question)).toBe("Sow in November.");
    expect(JSON.parse(call.mock.calls[0][1].body as string).system).toContain("simple Hindi");
  });

  it("stops at the daily photo limit", async () => {
    const t = setup();
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => reply("Looks like rust.")));
    const user = await signUp(t, "a@example.org");
    const photo = { lang: "en" as const, crop: "Wheat", jpegBase64: "aGVsbG8=" };
    for (let i = 0; i < DAILY_LIMITS.diagnose; i++) await user.action(api.advisor.diagnose, photo);
    await expect(user.action(api.advisor.diagnose, photo)).rejects.toEqual(error("limit"));
  });
});
