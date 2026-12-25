import { Email } from "@convex-dev/auth/providers/Email";
import { convexAuth } from "@convex-dev/auth/server";

const EmailCode = Email({
  id: "email-code",
  maxAge: 15 * 60,
  async generateVerificationToken() {
    const digits: string[] = [];
    while (digits.length < 8) {
      const [byte] = crypto.getRandomValues(new Uint8Array(1));
      if (byte < 250) digits.push(String(byte % 10)); // 250+ would favour low digits
    }
    return digits.join("");
  },
  async sendVerificationRequest({ identifier: email, token }) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.AUTH_RESEND_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.AUTH_EMAIL_FROM ?? "Kisan Mitra <onboarding@resend.dev>",
        to: [email],
        subject: "Your Kisan Mitra code",
        text: `Your sign-in code is ${token}. It works for 15 minutes.`,
      }),
    });
    if (!response.ok) throw new Error(`Could not send the code (${response.status})`);
  },
});

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [EmailCode],
});
