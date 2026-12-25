import { text, type Text } from "./lang";

export const SYMPTOMS = {
  yellowStripes: text("Yellow powdery stripes on leaves", "पत्तियों पर पीली पाउडर जैसी धारियाँ", "ਪੱਤਿਆਂ ਉੱਤੇ ਪੀਲੀਆਂ ਪਾਊਡਰ ਵਰਗੀਆਂ ਧਾਰੀਆਂ"),
  eyeSpots: text("Eye-shaped spots with grey centres", "बीच में राख जैसे रंग वाले आँख के आकार के धब्बे", "ਵਿਚਕਾਰੋਂ ਸਲੇਟੀ, ਅੱਖ ਵਰਗੇ ਧੱਬੇ"),
  tipDry: text("Leaves drying from the tip along wavy edges", "पत्तियाँ सिरे से लहरदार किनारों के साथ सूख रही हैं", "ਪੱਤੇ ਸਿਰੇ ਤੋਂ ਲਹਿਰਦਾਰ ਕਿਨਾਰਿਆਂ ਨਾਲ ਸੁੱਕ ਰਹੇ ਹਨ"),
  darkPatches: text("Dark, wet-looking patches that spread fast", "तेज़ी से फैलते गहरे, गीले दिखने वाले धब्बे", "ਤੇਜ਼ੀ ਨਾਲ ਫੈਲਦੇ ਗੂੜ੍ਹੇ, ਗਿੱਲੇ ਦਿਸਦੇ ਧੱਬੇ"),
  curl: text("Leaves curling, with thick veins", "पत्तियाँ मुड़ रही हैं और नसें मोटी हैं", "ਪੱਤੇ ਮੁੜ ਰਹੇ ਹਨ ਅਤੇ ਨਾੜਾਂ ਮੋਟੀਆਂ ਹਨ"),
  whiteInsects: text("Tiny white insects under leaves", "पत्तियों के नीचे छोटे सफ़ेद कीट", "ਪੱਤਿਆਂ ਹੇਠਾਂ ਛੋਟੇ ਚਿੱਟੇ ਕੀੜੇ"),
  bollHoles: text("Holes in bolls or flowers that do not open", "टिंडों में छेद या फूल का न खुलना", "ਟੀਂਡਿਆਂ ਵਿੱਚ ਮੋਰੀਆਂ ਜਾਂ ਫੁੱਲ ਨਾ ਖੁੱਲ੍ਹਣਾ"),
  sticky: text("Sticky leaves with clusters of small soft insects", "चिपचिपी पत्तियाँ और छोटे मुलायम कीटों के झुंड", "ਚਿਪਚਿਪੇ ਪੱਤੇ ਅਤੇ ਛੋਟੇ ਨਰਮ ਕੀੜਿਆਂ ਦੇ ਝੁੰਡ"),
  whorlHoles: text("Ragged holes and sawdust-like waste in the centre", "पौधे के बीच में कटे-फटे छेद और बुरादे जैसा मल", "ਬੂਟੇ ਦੇ ਵਿਚਕਾਰ ਕੱਟੇ-ਫੱਟੇ ਮੋਰੇ ਅਤੇ ਬੂਰੇ ਵਰਗਾ ਮਲ"),
  wilt: text("Plants wilting and drying in patches", "जगह-जगह पौधे मुरझाकर सूख रहे हैं", "ਥਾਂ-ਥਾਂ ਬੂਟੇ ਮੁਰਝਾ ਕੇ ਸੁੱਕ ਰਹੇ ਹਨ"),
  oldYellow: text("Older, lower leaves turning evenly pale yellow", "पुरानी, नीचे की पत्तियाँ एक समान पीली पड़ रही हैं", "ਪੁਰਾਣੇ, ਹੇਠਲੇ ਪੱਤੇ ਇੱਕਸਾਰ ਪੀਲੇ ਪੈ ਰਹੇ ਹਨ"),
} satisfies Record<string, Text>;
export type Symptom = keyof typeof SYMPTOMS;

export interface Problem {
  id: string;
  /** Crop id, or null when any crop can have it. */
  crop: string | null;
  name: Text;
  symptoms: Symptom[];
  /** First steps only. Product choice and dose belong to a local expert. */
  action: Text;
}

export const PROBLEMS: Problem[] = [
  {
    id: "yellowRust", crop: "wheat", symptoms: ["yellowStripes"],
    name: text("Yellow rust", "पीला रतुआ", "ਪੀਲੀ ਕੁੰਗੀ"),
    action: text(
      "Check the whole field and mark the first patches. Avoid extra nitrogen. Rust spreads quickly, so show a leaf to your KVK the same day.",
      "पूरा खेत देखें और पहले धब्बों वाली जगह पर निशान लगाएँ। अतिरिक्त नाइट्रोजन न डालें। रतुआ तेज़ी से फैलता है, इसलिए उसी दिन पत्ती अपने KVK को दिखाएँ।",
      "ਸਾਰਾ ਖੇਤ ਵੇਖੋ ਅਤੇ ਪਹਿਲੇ ਧੱਬਿਆਂ ਵਾਲੀ ਥਾਂ ਉੱਤੇ ਨਿਸ਼ਾਨ ਲਾਓ। ਵਾਧੂ ਨਾਈਟ੍ਰੋਜਨ ਨਾ ਪਾਓ। ਕੁੰਗੀ ਤੇਜ਼ੀ ਨਾਲ ਫੈਲਦੀ ਹੈ, ਇਸ ਲਈ ਉਸੇ ਦਿਨ ਪੱਤਾ ਆਪਣੇ KVK ਨੂੰ ਦਿਖਾਓ।"),
  },
  {
    id: "blast", crop: "rice", symptoms: ["eyeSpots"],
    name: text("Rice blast", "धान का झोंका (ब्लास्ट)", "ਝੋਨੇ ਦਾ ਭੁਰੜ ਰੋਗ (ਬਲਾਸਟ)"),
    action: text(
      "Stop nitrogen top-dressing for now and do not let the field dry out. Ask your KVK about a suitable fungicide.",
      "अभी नाइट्रोजन की टॉप ड्रेसिंग रोकें और खेत को सूखने न दें। सही फफूँदनाशक के बारे में अपने KVK से पूछें।",
      "ਹਾਲੇ ਨਾਈਟ੍ਰੋਜਨ ਪਾਉਣੀ ਰੋਕੋ ਅਤੇ ਖੇਤ ਨੂੰ ਸੁੱਕਣ ਨਾ ਦਿਓ। ਸਹੀ ਉੱਲੀਨਾਸ਼ਕ ਬਾਰੇ ਆਪਣੇ KVK ਤੋਂ ਪੁੱਛੋ।"),
  },
  {
    id: "bacterialBlight", crop: "rice", symptoms: ["tipDry"],
    name: text("Bacterial leaf blight", "जीवाणु झुलसा", "ਝੁਲਸ ਰੋਗ"),
    action: text(
      "Drain standing water if you can, stop extra nitrogen, and keep water from flowing into healthy fields.",
      "हो सके तो खड़ा पानी निकालें, अतिरिक्त नाइट्रोजन रोकें और इस खेत का पानी स्वस्थ खेतों में न जाने दें।",
      "ਹੋ ਸਕੇ ਤਾਂ ਖੜ੍ਹਾ ਪਾਣੀ ਕੱਢੋ, ਵਾਧੂ ਨਾਈਟ੍ਰੋਜਨ ਰੋਕੋ ਅਤੇ ਇਸ ਖੇਤ ਦਾ ਪਾਣੀ ਸਿਹਤਮੰਦ ਖੇਤਾਂ ਵਿੱਚ ਨਾ ਜਾਣ ਦਿਓ।"),
  },
  {
    id: "lateBlight", crop: "potato", symptoms: ["darkPatches"],
    name: text("Late blight", "पछेता झुलसा", "ਪਿਛੇਤਾ ਝੁਲਸ ਰੋਗ"),
    action: text(
      "Act today: it can destroy a field within days in cool, damp weather. Stop overhead watering, remove infected plants and call your KVK.",
      "आज ही कदम उठाएँ: ठंडे, नम मौसम में यह कुछ दिनों में खेत नष्ट कर सकता है। फव्वारा सिंचाई रोकें, रोगी पौधे हटाएँ और KVK को फ़ोन करें।",
      "ਅੱਜ ਹੀ ਕਦਮ ਚੁੱਕੋ: ਠੰਢੇ, ਸਿੱਲ੍ਹੇ ਮੌਸਮ ਵਿੱਚ ਇਹ ਕੁਝ ਦਿਨਾਂ ਵਿੱਚ ਖੇਤ ਤਬਾਹ ਕਰ ਸਕਦਾ ਹੈ। ਫੁਹਾਰਾ ਸਿੰਚਾਈ ਰੋਕੋ, ਬਿਮਾਰ ਬੂਟੇ ਪੁੱਟੋ ਅਤੇ KVK ਨੂੰ ਫ਼ੋਨ ਕਰੋ।"),
  },
  {
    id: "leafCurl", crop: "cotton", symptoms: ["curl", "whiteInsects"],
    name: text("Leaf curl virus, spread by whitefly", "पत्ती मरोड़ रोग (सफ़ेद मक्खी से फैलता है)", "ਪੱਤਾ ਮਰੋੜ ਰੋਗ (ਚਿੱਟੀ ਮੱਖੀ ਨਾਲ ਫੈਲਦਾ ਹੈ)"),
    action: text(
      "Remove badly curled plants and weeds, and hang yellow sticky traps. Sprays control the whitefly, not the virus.",
      "बहुत मुड़े हुए पौधे और खरपतवार हटाएँ और पीले चिपचिपे ट्रैप लगाएँ। छिड़काव सफ़ेद मक्खी को रोकता है, वायरस को नहीं।",
      "ਬਹੁਤ ਮੁੜੇ ਹੋਏ ਬੂਟੇ ਅਤੇ ਨਦੀਨ ਪੁੱਟੋ ਅਤੇ ਪੀਲੇ ਚਿਪਚਿਪੇ ਟਰੈਪ ਲਾਓ। ਸਪਰੇਅ ਚਿੱਟੀ ਮੱਖੀ ਨੂੰ ਰੋਕਦੀ ਹੈ, ਵਾਇਰਸ ਨੂੰ ਨਹੀਂ।"),
  },
  {
    id: "bollworm", crop: "cotton", symptoms: ["bollHoles"],
    name: text("Bollworm", "टिंडे की सुंडी", "ਟੀਂਡੇ ਦੀ ਸੁੰਡੀ"),
    action: text(
      "Open 20 bolls from different parts of the field and count those with larvae. Destroy fallen bolls and take the count to your KVK.",
      "खेत के अलग-अलग हिस्सों से 20 टिंडे खोलें और सुंडी वाले टिंडे गिनें। गिरे हुए टिंडे नष्ट करें और यह गिनती KVK को बताएँ।",
      "ਖੇਤ ਦੇ ਵੱਖ-ਵੱਖ ਹਿੱਸਿਆਂ ਤੋਂ 20 ਟੀਂਡੇ ਖੋਲ੍ਹੋ ਅਤੇ ਸੁੰਡੀ ਵਾਲੇ ਗਿਣੋ। ਡਿੱਗੇ ਟੀਂਡੇ ਨਸ਼ਟ ਕਰੋ ਅਤੇ ਇਹ ਗਿਣਤੀ KVK ਨੂੰ ਦੱਸੋ।"),
  },
  {
    id: "aphid", crop: "mustard", symptoms: ["sticky"],
    name: text("Aphids", "माहू (चेपा)", "ਚੇਪਾ (ਤੇਲਾ)"),
    action: text(
      "Pinch off and destroy infested tips early. Do not spray while bees are active or when ladybirds are many.",
      "शुरू में ही कीट लगे सिरे तोड़कर नष्ट करें। मधुमक्खियों के सक्रिय रहने पर या लेडीबर्ड ज़्यादा होने पर छिड़काव न करें।",
      "ਸ਼ੁਰੂ ਵਿੱਚ ਹੀ ਕੀੜੇ ਵਾਲੀਆਂ ਟਾਹਣੀਆਂ ਤੋੜ ਕੇ ਨਸ਼ਟ ਕਰੋ। ਮਧੂ-ਮੱਖੀਆਂ ਦੇ ਕੰਮ ਵੇਲੇ ਜਾਂ ਲੇਡੀਬਰਡ ਜ਼ਿਆਦਾ ਹੋਣ ਉੱਤੇ ਸਪਰੇਅ ਨਾ ਕਰੋ।"),
  },
  {
    id: "fallArmyworm", crop: "maize", symptoms: ["whorlHoles"],
    name: text("Fall armyworm", "फॉल आर्मीवर्म", "ਫਾਲ ਆਰਮੀਵਰਮ"),
    action: text(
      "Look into the plant centres at dawn or dusk and crush larvae and egg masses by hand. Small larvae are far easier to control, so act early.",
      "सुबह या शाम पौधे के बीच में देखें और सुंडी व अंडों के गुच्छे हाथ से नष्ट करें। छोटी सुंडी रोकना आसान है, इसलिए जल्दी करें।",
      "ਸਵੇਰੇ ਜਾਂ ਸ਼ਾਮ ਬੂਟੇ ਦੇ ਵਿਚਕਾਰ ਵੇਖੋ ਅਤੇ ਸੁੰਡੀਆਂ ਤੇ ਆਂਡਿਆਂ ਦੇ ਗੁੱਛੇ ਹੱਥ ਨਾਲ ਨਸ਼ਟ ਕਰੋ। ਛੋਟੀ ਸੁੰਡੀ ਰੋਕਣੀ ਸੌਖੀ ਹੈ, ਇਸ ਲਈ ਛੇਤੀ ਕਰੋ।"),
  },
  {
    id: "gramWilt", crop: "gram", symptoms: ["wilt"],
    name: text("Wilt", "उकठा रोग", "ਉਖੇੜਾ ਰੋਗ"),
    action: text(
      "Pull out and burn wilted plants. The fungus stays in the soil, so grow another crop here next time and choose a resistant variety.",
      "मुरझाए पौधे उखाड़कर जला दें। फफूँद मिट्टी में रहती है, इसलिए अगली बार यहाँ दूसरी फसल लें और रोग-रोधी किस्म चुनें।",
      "ਮੁਰਝਾਏ ਬੂਟੇ ਪੁੱਟ ਕੇ ਸਾੜ ਦਿਓ। ਉੱਲੀ ਮਿੱਟੀ ਵਿੱਚ ਰਹਿੰਦੀ ਹੈ, ਇਸ ਲਈ ਅਗਲੀ ਵਾਰ ਇੱਥੇ ਹੋਰ ਫ਼ਸਲ ਬੀਜੋ ਅਤੇ ਰੋਗ-ਰੋਧੀ ਕਿਸਮ ਚੁਣੋ।"),
  },
  {
    id: "nitrogen", crop: null, symptoms: ["oldYellow"],
    name: text("Possible nitrogen shortage", "नाइट्रोजन की संभावित कमी", "ਨਾਈਟ੍ਰੋਜਨ ਦੀ ਸੰਭਾਵਿਤ ਘਾਟ"),
    action: text(
      "Compare with your Soil Health Card before adding urea. Waterlogging looks the same, so check drainage first.",
      "यूरिया डालने से पहले अपने मृदा स्वास्थ्य कार्ड से मिलाएँ। जलभराव में भी ऐसा दिखता है, इसलिए पहले पानी की निकासी देखें।",
      "ਯੂਰੀਆ ਪਾਉਣ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਮਿੱਟੀ ਸਿਹਤ ਕਾਰਡ ਨਾਲ ਮਿਲਾਓ। ਪਾਣੀ ਖੜ੍ਹਨ ਨਾਲ ਵੀ ਇੰਝ ਹੀ ਦਿਸਦਾ ਹੈ, ਇਸ ਲਈ ਪਹਿਲਾਂ ਨਿਕਾਸੀ ਵੇਖੋ।"),
  },
];

/** Symptoms worth asking about for a crop. */
export function symptomsFor(cropId: string): Symptom[] {
  const relevant = PROBLEMS.filter((p) => p.crop === cropId || p.crop === null);
  return [...new Set(relevant.flatMap((p) => p.symptoms))];
}

/** Problems of this crop that share a symptom, closest match first. */
export function matchProblems(cropId: string, seen: Symptom[]): Problem[] {
  const share = (p: Problem) => p.symptoms.filter((s) => seen.includes(s)).length / p.symptoms.length;
  return PROBLEMS.filter((p) => (p.crop === cropId || p.crop === null) && share(p) > 0).sort(
    (a, b) => share(b) - share(a),
  );
}

/** Crops the checker knows a specific problem for. */
export const CHECKED_CROPS = [...new Set(PROBLEMS.flatMap((p) => (p.crop ? [p.crop] : [])))];
