# Kisan Mitra

A crop advice app for small farmers, in English, Hindi and Punjabi. You tell it where your field is and it tells you what to do today: spray or don't, water or wait.

This is my team's idea for Smart India Hackathon 2025, turned into a demo you can run. The problem statement was SIH25010, *Smart Crop Advisory System for Small and Marginal Farmers*.

| Today's advice | Crop doctor, in Hindi | Picking a crop, in Punjabi |
| --- | --- | --- |
| ![Today screen saying do not spray now](docs/screenshots/today.png) | ![Crop doctor in Hindi](docs/screenshots/doctor-hindi.png) | ![Crop ranking in Punjabi](docs/screenshots/crops-punjabi.png) |

*The weather in these screenshots is made up.*

## The problem

About 86% of farm holdings in India are under two hectares ([Agriculture Census 2015-16](https://rsdebate.nic.in/bitstream/123456789/735788/1/PQ_258_16122022_U1127_p134_p135.pdf)). If you farm one of them, three things make life harder than it should be:

- **A lot of it is guesswork.** Which crop, when to spray, when to water. Spray a few hours before rain and that money is gone.
- **The information is all over the place.** Weather is on one site, mandi prices on another, schemes on a third, and most of it is in English only.
- **Loans and insurance are confusing.** The schemes exist. Knowing which one fits you and where to apply is the hard part.

## The idea

Most farming apps show you data. A farmer looking at "82% chance of rain" still has to work out what to do about it. So Kisan Mitra says it straight: **Do not spray now.** The reason comes after, in one line, and you can have it read out loud.

Everything else follows from that. Big buttons, short sentences, your own language, and it still opens when the network doesn't.

## What it does

- **Today.** Turns a 5-day forecast into one clear instruction, plus anything else to watch for.
- **Crops.** Ranks 12 crops for your season, soil, water and soil pH.
- **Crop doctor.** Tick what you see on the plant and it lists likely problems and what to do first.
- **Ask.** Type or speak a question about weather, crops, pests, prices, loans or insurance.
- **Mandi prices.** Search by crop, mandi or state. Searching गेहूँ finds Wheat too.
- **Loans and insurance.** Goes straight to the official KCC, PMFBY, PM-KISAN and Soil Health Card sites.
- **Community.** A place to ask other farmers.

## How it works

**Weather advice** is a set of plain rules over today and tomorrow. Rain likely? Don't spray. 10 mm or more coming? Hold off irrigation. 4°C or lower? Protect against frost. The most urgent one goes on top.

**Crop ranking** is a score out of 100: 40 for soil, 35 for water, 25 for pH. No soil test? Then it scores on soil and water alone.

**Crop doctor** matches symptoms to problems known for that crop. It never gives a pesticide dose. It sends you to the Kisan Call Centre or your nearest KVK for that, because a wrong dose can do real damage.

**Ask** looks for keywords in all three languages, so it works offline. There's also code for real AI answers, which needs a key.

## What's real and what isn't

- The advice rules, crop ranking, symptom checker, three languages and offline mode all work.
- **Mandi prices are sample numbers.** The app says so on the screen. `scripts/fetch_prices.py` can swap in a price CSV from data.gov.in.
- AI chat, photo diagnosis, email sign-in and a shared community are written and tested in `convex/`, but not deployed. Without them, community posts just stay in your browser.
- Applying for a loan inside the app was part of the idea, it isn't built yet.
- The farming rules are general guidance. An agronomist should check them, and native speakers should check the Hindi and Punjabi, before a real farmer relies on this.

## Who pays for it

Farmers don't. The plan was subscriptions for government and agri-tech partners, plus referral fees from loan and insurance partners. Anything promoted would have to be clearly marked.

## Run it

You need Node.js 22.12 or newer. No account, no API key.

```bash
git clone https://github.com/vishesh-techy/kisan-mitra.git
cd kisan-mitra
npm install
npm run dev
npm test      # 28 tests
```

<details>
<summary>Turning on sign-in and AI (optional)</summary>

```bash
npx convex dev                 # makes a Convex project, keep it running
npx @convex-dev/auth           # sets up sign-in keys
npx convex env set AUTH_RESEND_KEY <key>      # sends the email codes
npx convex env set ANTHROPIC_API_KEY <key>    # AI chat and photo checks
npx convex env set ADMIN_EMAILS you@example.com
```

AI calls cost money, so there's a daily limit per person in `convex/limits.ts`.

</details>

## Project structure

| Folder | What's in it |
| --- | --- |
| `shared/` | The advice rules: weather, crops, symptoms |
| `src/` | The app screens and all the translations |
| `convex/` | Backend: sign-in, community, admin, AI |
| `scripts/` | Python script that loads mandi prices |
| `tests/` | Tests for the rules and the backend |

## Tech stack

TypeScript · React · Vite · Tailwind CSS · Convex · Python

Weather comes from [Open-Meteo](https://open-meteo.com/), which is free for non-commercial use.

---

Vishesh Gyanchandani · [LinkedIn](https://www.linkedin.com/in/vishesh-gyanchandanii) · vigyan86@gmail.com
