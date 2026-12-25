import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";

const lang = v.union(v.literal("en"), v.literal("hi"), v.literal("pa"));
const LANGUAGE = { en: "simple English", hi: "simple Hindi", pa: "simple Punjabi in Gurmukhi script" };
const MAX_IMAGE = 2_000_000; // base64 characters, about 1.5 MB

const RULES = `You advise small and marginal farmers in India.
- Answer in under 120 words, in short plain sentences. No markdown: the answer is read aloud.
- Start with what to do. If the crop, stage or place matters and is missing, ask one question.
- Never give a pesticide dose or mixture. Suggest non-chemical steps first and say that a Krishi Vigyan Kendra (KVK) or the Kisan Call Centre, 1800-180-1551, can confirm product and dose.
- Do not guess prices, scheme amounts, deadlines or eligibility. Point to the Prices or Money page of the app.
- If you are unsure, say so.
- Only answer questions about farming and rural livelihoods.
- If someone may have been poisoned by a pesticide, tell them to get medical help at once (112) and take the product label along.`;

type Block =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } };
type Message = { role: "user" | "assistant"; content: string | Block[] };

async function callClaude(system: string, messages: Message[]): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
      max_tokens: 1500,
      system,
      messages,
    }),
  });
  if (!response.ok) {
    console.error("Claude API error", response.status, await response.text());
    throw new ConvexError("aiFailed");
  }
  const data = await response.json();
  const text = (data.content as { type: string; text?: string }[])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
  if (!text) throw new ConvexError("aiFailed");
  return text;
}

function requireKey() {
  if (!process.env.ANTHROPIC_API_KEY) throw new ConvexError("aiOff");
}

export const ask = action({
  args: {
    lang,
    /** Place and forecast, written by the app. */
    context: v.string(),
    messages: v.array(
      v.object({ role: v.union(v.literal("user"), v.literal("assistant")), content: v.string() }),
    ),
  },
  handler: async (ctx, args): Promise<string> => {
    requireKey();
    const messages = args.messages.slice(-9);
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages.at(-1)!.role !== "user") throw new ConvexError("textLength");
    if (messages.some((m) => !m.content.trim() || m.content.length > 3000)) throw new ConvexError("textLength");
    await ctx.runMutation(internal.limits.useAi, { kind: "ask" });
    return callClaude(
      `${RULES}\nReply in ${LANGUAGE[args.lang]}.\nField information: ${args.context.slice(0, 600) || "none"}`,
      messages,
    );
  },
});

/** Look at one crop photo. The photo is passed on for the answer and not stored here. */
export const diagnose = action({
  args: { lang, crop: v.string(), jpegBase64: v.string() },
  handler: async (ctx, args): Promise<string> => {
    requireKey();
    if (args.jpegBase64.length > MAX_IMAGE) throw new ConvexError("photoSize");
    await ctx.runMutation(internal.limits.useAi, { kind: "diagnose" });
    return callClaude(`${RULES}\nReply in ${LANGUAGE[args.lang]}.`, [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: args.jpegBase64 } },
          {
            type: "text",
            text: `Crop: ${args.crop.slice(0, 40)}. What is the most likely problem, how sure are you, and what should I do first? If the photo is unclear or not a plant, say so and ask for a better one.`,
          },
        ],
      },
    ]);
  },
});
