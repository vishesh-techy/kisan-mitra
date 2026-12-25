import { describe, expect, it } from "vitest";
import { understand } from "../shared/assistant";
import { CROPS, findCrop, recommendCrops } from "../shared/crops";
import { LANGS } from "../shared/lang";
import { matchProblems, PROBLEMS, SYMPTOMS, symptomsFor } from "../shared/problems";
import { farmAlerts, parseOpenMeteo, type DayForecast, type Forecast } from "../shared/weather";
import { STRINGS, translator } from "../src/i18n";
import { basicAnswer, pricesFor } from "../src/lib/answer";
import priceFile from "../public/data/prices.json";

const calm: DayForecast = { date: "2026-01-10", max: 24, min: 10, rain: 0, rainChance: 5, wind: 8 };
const forecast = (day: Partial<DayForecast> = {}, now = {}): Forecast => ({
  now: { temp: 20, humidity: 50, wind: 5, ...now },
  days: [{ ...calm, ...day }, calm],
});
const codes = (f: Forecast) => farmAlerts(f).map((a) => a.code);

describe("weather alerts", () => {
  it("calls a calm, dry day good", () => {
    expect(codes(forecast())).toEqual(["goodDay"]);
  });
  it("stops spraying and irrigation before rain", () => {
    expect(codes(forecast({ rain: 15, rainChance: 80 }))).toEqual(["noSpray", "holdWater"]);
  });
  it("puts danger first", () => {
    expect(codes(forecast({ rain: 90, rainChance: 95 }))[0]).toBe("heavyRain");
    expect(codes(forecast({ min: 2 }))).toEqual(["frost"]);
    expect(codes(forecast({ max: 44 }))).toEqual(["heat"]);
  });
  it("warns about wind and fungus", () => {
    expect(codes(forecast({ wind: 25 }, { humidity: 90 }))).toEqual(["windySpray", "fungus"]);
  });
  it("ignores rain more than two days away", () => {
    const f = forecast();
    f.days.push({ ...calm, rain: 100, rainChance: 100 });
    expect(codes(f)).toEqual(["goodDay"]);
  });
  it("reads an Open-Meteo response", () => {
    const parsed = parseOpenMeteo({
      current: { temperature_2m: 21.4, relative_humidity_2m: 60, wind_speed_10m: 7 },
      daily: {
        time: ["2026-01-10"], temperature_2m_max: [25], temperature_2m_min: [9],
        precipitation_sum: [null], precipitation_probability_max: [null], wind_speed_10m_max: [12],
      },
    });
    expect(parsed.days).toEqual([{ date: "2026-01-10", max: 25, min: 9, rain: 0, rainChance: 0, wind: 12 }]);
  });
});

describe("crop matching", () => {
  it("only lists crops for the season, best first", () => {
    const result = recommendCrops({ season: "rabi", soil: "alluvial", water: 2, ph: 7 });
    expect(result.every((m) => m.crop.seasons.includes("rabi"))).toBe(true);
    expect(result.map((m) => m.score)).toEqual(result.map((m) => m.score).sort((a, b) => b - a));
    expect(result.find((m) => m.crop.id === "wheat")!.score).toBe(100);
  });
  it("ranks bajra above rice on dry sandy land", () => {
    const ids = recommendCrops({ season: "kharif", soil: "sandy", water: 1 }).map((m) => m.crop.id);
    expect(ids.indexOf("bajra")).toBeLessThan(ids.indexOf("rice"));
  });
  it("can reach 100 without a pH", () => {
    expect(recommendCrops({ season: "rabi", soil: "black", water: 3 })[0].score).toBe(100);
  });
  it("finds crops by name in each language", () => {
    expect(findCrop("What is the price of wheat?")?.id).toBe("wheat");
    expect(findCrop("green gram rate")?.id).toBe("moong");
    expect(findCrop("मूँगफली का भाव")?.id).toBe("groundnut");
    expect(findCrop("ਕਣਕ ਦਾ ਭਾਅ")?.id).toBe("wheat");
    expect(findCrop("hello")).toBeUndefined();
  });
});

describe("crop doctor", () => {
  it("matches a symptom to the right crop only", () => {
    expect(matchProblems("rice", ["eyeSpots"]).map((p) => p.id)).toEqual(["blast"]);
    expect(matchProblems("wheat", ["eyeSpots"])).toEqual([]);
  });
  it("offers at least one symptom for every crop", () => {
    for (const crop of CROPS) expect(symptomsFor(crop.id).length).toBeGreaterThan(0);
  });
  it("never states a pesticide dose", () => {
    for (const p of PROBLEMS) expect(p.action.en).not.toMatch(/\d\s*(ml|g|gm|kg|l|litre)\b/i);
  });
});

describe("offline assistant", () => {
  const ask = (q: string, lang: (typeof LANGS)[number] = "en", f?: Forecast) =>
    basicAnswer(q, { t: translator(lang), lang, forecast: f, prices: priceFile.rows });

  it("answers every example question in every language", () => {
    const expected = ["weather", "price", "problem", "loan"];
    for (const lang of LANGS) {
      const t = translator(lang);
      expect([t("eg1"), t("eg2"), t("eg3"), t("eg4")].map((q) => understand(q).intent)).toEqual(expected);
    }
  });
  it("uses the saved forecast", () => {
    expect(ask("Should I spray today?", "en", forecast({ rain: 15, rainChance: 80 })).text).toContain("Do not spray");
    expect(ask("Should I spray today?").link?.to).toBe("/");
  });
  it("finds prices across languages and naming styles", () => {
    expect(ask("गेहूँ का भाव", "hi").text).toContain("2,550");
    const find = (id: string) => pricesFor(CROPS.find((c) => c.id === id)!, priceFile.rows).length;
    expect(find("rice")).toBe(1); // "Paddy(Dhan)(Common)"
    expect(find("gram")).toBe(1); // "Bengal Gram(Gram)(Whole)"
  });
  it("sends anything else to the call centre", () => {
    expect(ask("Tell me a joke").text).toContain("1800-180-1551");
  });
});

describe("translations", () => {
  it("have no blanks and keep the same placeholders", () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [key, row] of Object.entries(STRINGS))
      for (const value of row) {
        expect(value.trim(), key).not.toBe("");
        expect(holes(value), key).toBe(holes(row[0]));
      }
    for (const item of [...Object.values(SYMPTOMS), ...CROPS.map((c) => c.name)])
      for (const lang of LANGS) expect(item[lang]).not.toBe("");
  });
});
