import { convexTest } from "convex-test";
import { exportPKCS8, generateKeyPair } from "jose";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{ts,js}");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("signs in with the emailed code, and not with a wrong one", async () => {
  const { privateKey } = await generateKeyPair("RS256", { extractable: true });
  vi.stubEnv("JWT_PRIVATE_KEY", await exportPKCS8(privateKey));
  vi.stubEnv("CONVEX_SITE_URL", "https://example.convex.site");
  vi.stubEnv("SITE_URL", "http://localhost:5173");
  vi.stubEnv("AUTH_RESEND_KEY", "test");
  const send = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ id: "1" }));
  vi.stubGlobal("fetch", send);

  const t = convexTest(schema, modules);
  const email = "asha@example.org";
  const signIn = (params: Record<string, string>) =>
    t.action(api.auth.signIn, { provider: "email-code", params: { email, ...params } });

  await signIn({});
  const mail = JSON.parse(send.mock.calls[0][1].body as string);
  expect(mail.to).toEqual([email]);
  const code = mail.text.match(/\b\d{8}\b/)[0];

  const wrong = code === "00000000" ? "11111111" : "00000000";
  await expect(signIn({ code: wrong })).rejects.toThrow();
  const { tokens } = await signIn({ code });
  expect(tokens?.token).toBeTruthy();
});
