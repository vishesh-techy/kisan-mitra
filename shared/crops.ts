import { text, type Text } from "./lang";

export type Season = "kharif" | "rabi" | "zaid";
export type Soil = "alluvial" | "black" | "red" | "sandy" | "clay";
export type Water = 1 | 2 | 3; // 1 rain-fed, 2 some irrigation, 3 assured irrigation

export interface Crop {
  id: string;
  name: Text;
  /** Extra words people use for the crop, and names used in mandi price data. */
  aliases: string[];
  seasons: Season[];
  soils: Soil[];
  ph: [number, number];
  water: Water;
  /** Approximate days from sowing to harvest. */
  days: [number, number];
}

/**
 * Indicative ranges for general guidance. Varieties and districts differ, so
 * have these reviewed by a local agronomist before using them in the field.
 */
export const CROPS: Crop[] = [
  { id: "rice", name: text("Rice (paddy)", "धान", "ਝੋਨਾ"), aliases: ["rice", "paddy", "चावल", "ਚੌਲ"], seasons: ["kharif"], soils: ["alluvial", "clay", "black"], ph: [5.0, 8.0], water: 3, days: [110, 150] },
  { id: "wheat", name: text("Wheat", "गेहूँ", "ਕਣਕ"), aliases: ["गेहूं", "gehu", "kanak"], seasons: ["rabi"], soils: ["alluvial", "clay", "black"], ph: [6.0, 8.0], water: 2, days: [110, 150] },
  { id: "maize", name: text("Maize", "मक्का", "ਮੱਕੀ"), aliases: ["corn", "makka", "makki"], seasons: ["kharif", "rabi", "zaid"], soils: ["alluvial", "red", "black"], ph: [5.5, 7.8], water: 2, days: [80, 120] },
  { id: "bajra", name: text("Pearl millet (bajra)", "बाजरा", "ਬਾਜਰਾ"), aliases: ["bajra", "millet"], seasons: ["kharif", "zaid"], soils: ["sandy", "red", "alluvial"], ph: [6.0, 8.5], water: 1, days: [70, 95] },
  { id: "cotton", name: text("Cotton", "कपास", "ਨਰਮਾ"), aliases: ["kapas", "narma", "ਕਪਾਹ"], seasons: ["kharif"], soils: ["black", "alluvial", "red"], ph: [6.0, 8.5], water: 2, days: [150, 190] },
  { id: "soybean", name: text("Soybean", "सोयाबीन", "ਸੋਇਆਬੀਨ"), aliases: ["soyabean", "soya"], seasons: ["kharif"], soils: ["black", "alluvial"], ph: [6.0, 7.5], water: 1, days: [90, 115] },
  { id: "groundnut", name: text("Groundnut", "मूँगफली", "ਮੂੰਗਫਲੀ"), aliases: ["peanut", "मूंगफली", "moongfali"], seasons: ["kharif", "zaid"], soils: ["sandy", "red", "alluvial"], ph: [6.0, 7.5], water: 1, days: [100, 130] },
  { id: "tur", name: text("Pigeon pea (arhar/tur)", "अरहर", "ਅਰਹਰ"), aliases: ["arhar", "tur", "तुअर"], seasons: ["kharif"], soils: ["black", "red", "alluvial"], ph: [6.0, 7.8], water: 1, days: [130, 200] },
  { id: "moong", name: text("Green gram (moong)", "मूँग", "ਮੂੰਗੀ"), aliases: ["green gram", "moong", "मूंग"], seasons: ["kharif", "zaid"], soils: ["alluvial", "sandy", "red"], ph: [6.0, 7.8], water: 1, days: [60, 75] },
  { id: "mustard", name: text("Mustard", "सरसों", "ਸਰ੍ਹੋਂ"), aliases: ["sarson", "ਸਰੋਂ"], seasons: ["rabi"], soils: ["alluvial", "sandy"], ph: [6.0, 8.0], water: 1, days: [105, 145] },
  { id: "gram", name: text("Chickpea (gram)", "चना", "ਛੋਲੇ"), aliases: ["bengal gram", "chana", "chole"], seasons: ["rabi"], soils: ["black", "alluvial", "red", "sandy"], ph: [6.0, 8.0], water: 1, days: [95, 130] },
  { id: "potato", name: text("Potato", "आलू", "ਆਲੂ"), aliases: ["aloo", "aalu"], seasons: ["rabi"], soils: ["alluvial", "sandy"], ph: [5.2, 7.0], water: 3, days: [80, 120] },
];

export interface FieldInput {
  season: Season;
  soil: Soil;
  water: Water;
  /** Leave out when the farmer has no soil test. */
  ph?: number;
}

export type Fit = "good" | "partial" | "poor";
export interface CropMatch {
  crop: Crop;
  score: number; // 0–100
  soil: Fit;
  water: Fit;
  ph: Fit | "unknown";
}

const POINTS = {
  soil: { good: 40, partial: 0, poor: 0 },
  water: { good: 35, partial: 10, poor: 0 },
  ph: { good: 25, partial: 12, poor: 0 },
};

function phFit(ph: number, [low, high]: [number, number]): Fit {
  if (ph >= low && ph <= high) return "good";
  return ph >= low - 0.5 && ph <= high + 0.5 ? "partial" : "poor";
}

/** Crops that suit the season, best match first. */
export function recommendCrops(field: FieldInput): CropMatch[] {
  return CROPS.filter((crop) => crop.seasons.includes(field.season))
    .map((crop): CropMatch => {
      const soil: Fit = crop.soils.includes(field.soil) ? "good" : "poor";
      const shortBy = crop.water - field.water;
      const water: Fit = shortBy <= 0 ? "good" : shortBy === 1 ? "partial" : "poor";
      const ph = field.ph === undefined ? "unknown" : phFit(field.ph, crop.ph);
      let score = POINTS.soil[soil] + POINTS.water[water];
      // Without a pH the other two factors are scaled up to fill 100 points.
      score = ph === "unknown" ? (score / 75) * 100 : score + POINTS.ph[ph];
      return { crop, score: Math.round(score), soil, water, ph };
    })
    .sort((a, b) => b.score - a.score);
}

/** The first crop named anywhere in a sentence, in any supported language. */
export function findCrop(sentence: string): Crop | undefined {
  const s = sentence.toLowerCase();
  const has = (word: string) =>
    /^[a-z ]+$/.test(word) ? new RegExp(`\\b${word}\\b`).test(s) : s.includes(word);
  return CROPS.map((crop) => ({
    crop,
    longest: Math.max(
      0,
      ...[crop.id, crop.name.hi, crop.name.pa, ...crop.aliases].filter(has).map((w) => w.length),
    ),
  }))
    .filter((c) => c.longest > 0)
    // "green gram" must win over "gram", and मूँगफली over मूँग.
    .sort((a, b) => b.longest - a.longest)[0]?.crop;
}
