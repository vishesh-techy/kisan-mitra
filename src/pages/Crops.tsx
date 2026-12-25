import { useState } from "react";
import { recommendCrops, type Season, type Soil, type Water } from "../../shared/crops";
import { Choices, Note, Page } from "../components";
import { useApp } from "../state";

const SEASONS: Season[] = ["kharif", "rabi", "zaid"];
const SOILS: Soil[] = ["alluvial", "black", "red", "sandy", "clay"];
const WATERS: Water[] = [1, 2, 3];

/** The season a farmer is most likely planning for this month. */
function seasonNow(month = new Date().getMonth()): Season {
  if (month >= 1 && month <= 3) return "zaid";
  return month >= 4 && month <= 8 ? "kharif" : "rabi";
}

export default function Crops() {
  const { t, lang } = useApp();
  const [season, setSeason] = useState<Season>(seasonNow);
  const [soil, setSoil] = useState<Soil>("alluvial");
  const [water, setWater] = useState<Water>(2);
  const [phText, setPh] = useState("");

  const ph = Number(phText);
  const phOk = phText !== "" && ph >= 3 && ph <= 11;
  const matches = recommendCrops({ season, soil, water, ph: phOk ? ph : undefined });

  return (
    <Page title={t("cropsTitle")}>
      <Choices label={t("season")} value={season} onChange={setSeason} options={SEASONS.map((s) => ({ value: s, label: t(s) }))} />
      <Choices label={t("soil")} value={soil} onChange={setSoil} options={SOILS.map((s) => ({ value: s, label: t(s) }))} />
      <Choices label={t("water")} value={water} onChange={setWater} options={WATERS.map((w) => ({ value: w, label: t(`water${w}`) }))} />
      <label className="block font-bold" htmlFor="ph">{t("ph")}</label>
      <p id="ph-hint" className="text-soft">{t("phHint")}</p>
      <input
        id="ph" aria-describedby="ph-hint" className="field mt-2 max-w-32" type="number" inputMode="decimal"
        min="3" max="11" step="0.1" placeholder="7.0" value={phText} onChange={(e) => setPh(e.target.value)}
      />

      <ol className="mt-8 divide-y divide-line border-y border-line" aria-live="polite">
        {matches.map(({ crop, score, soil, water, ph }) => (
          <li key={crop.id} className="py-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2>{crop.name[lang]}</h2>
              <span className="shrink-0 font-bold">{t("match", { n: score })}</span>
            </div>
            <div className="my-2 h-2 rounded-sm bg-sprout">
              <div className={`h-full rounded-sm ${score >= 70 ? "bg-leaf" : "bg-mustard"}`} style={{ width: `${score}%` }} />
            </div>
            <p className="text-soft">
              {[
                t(soil === "good" ? "soilgood" : "soilpoor"),
                t(`water${water}`),
                ...(ph === "unknown" ? [] : [t(`ph${ph}`)]),
                t("days", { a: crop.days[0], b: crop.days[1] }),
              ].join(", ")}
            </p>
          </li>
        ))}
      </ol>
      <Note>{t("cropsNote")}</Note>
    </Page>
  );
}
