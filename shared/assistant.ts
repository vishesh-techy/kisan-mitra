import { findCrop, type Crop } from "./crops";

export type Intent = "loan" | "insurance" | "price" | "weather" | "problem" | "crop" | "unknown";

// Order matters: "loan for wheat" is about the loan, not the wheat.
const WORDS: [Intent, RegExp][] = [
  ["insurance", /\b(insurance|bima|pmfby|claim)\b|बीमा|ਬੀਮਾ/i],
  ["loan", /\b(loan|credit|kcc|karz|bank|pm-?kisan)\b|ऋण|कर्ज|क़र्ज़|लोन|ਕਰਜ਼|ਕਰਜ|ਲੋਨ/i],
  ["price", /\b(price|prices|rate|rates|mandi|bhav|sell)\b|भाव|मंडी|दाम|ਭਾਅ|ਮੰਡੀ|ਰੇਟ/i],
  ["problem", /\b(pest|pests|disease|insect|insects|yellow|spots?|keeda|rog)\b|कीट|कीड़|रोग|बीमारी|पीली|धब्ब|ਕੀੜ|ਰੋਗ|ਬਿਮਾਰੀ|ਪੀਲੇ|ਧੱਬ/i],
  ["weather", /\b(weather|rain|spray|irrigate|irrigation|water|mausam|forecast)\b|मौसम|बारिश|वर्षा|छिड़काव|सिंचाई|पानी|ਮੌਸਮ|ਮੀਂਹ|ਸਪਰੇਅ|ਸਿੰਚਾਈ|ਪਾਣੀ/i],
  ["crop", /\b(crop|crops|sow|grow|plant|fasal|soil)\b|फसल|फ़सल|बोऊ|बोना|बुवाई|मिट्टी|ਫ਼ਸਲ|ਫਸਲ|ਬੀਜ|ਮਿੱਟੀ/i],
];

/** Work out what a question is about without a network connection. */
export function understand(question: string): { intent: Intent; crop?: Crop } {
  const crop = findCrop(question);
  const intent = WORDS.find(([, pattern]) => pattern.test(question))?.[0];
  return { intent: intent ?? (crop ? "crop" : "unknown"), crop };
}
