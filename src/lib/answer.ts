import { understand } from "../../shared/assistant";
import type { Crop } from "../../shared/crops";
import type { Lang } from "../../shared/lang";
import { farmAlerts, type Forecast } from "../../shared/weather";
import type { Key, Translate } from "../i18n";
import type { Price } from "./api";

export interface Answer {
  text: string;
  link?: { to: string; label: Key };
}

/** Prices for a crop, matching the English names used in mandi data. */
export function pricesFor(crop: Crop, rows: Price[]): Price[] {
  const names = [crop.id, ...crop.aliases].map((n) => n.toLowerCase());
  return rows.filter((row) => {
    const commodity = row.commodity.toLowerCase();
    return names.some((n) => new RegExp(`(^|[^\\p{L}])${n}($|[^\\p{L}])`, "u").test(commodity));
  });
}

/** Answer from built-in rules and saved data, with no network. */
export function basicAnswer(
  question: string,
  { t, lang, forecast, prices }: { t: Translate; lang: Lang; forecast?: Forecast; prices: Price[] },
): Answer {
  const { intent, crop } = understand(question);
  switch (intent) {
    case "weather": {
      if (!forecast) return { text: t("aNeedPlace"), link: { to: "/", label: "today" } };
      const text = farmAlerts(forecast)
        .slice(0, 2)
        .map((a) => `${t(a.code)}. ${t(`${a.code}Do`, { n: a.value })}`)
        .join(" ");
      return { text, link: { to: "/", label: "today" } };
    }
    case "price": {
      const best = crop && pricesFor(crop, prices).sort((a, b) => b.modal - a.modal)[0];
      const text = best
        ? t("aPrice", { crop: crop.name[lang], price: best.modal.toLocaleString("en-IN"), market: best.market })
        : t("aPriceNone");
      return { text, link: { to: "/prices", label: "prices" } };
    }
    case "loan":
      return { text: t("aLoan"), link: { to: "/money", label: "money" } };
    case "insurance":
      return { text: t("aInsurance"), link: { to: "/money", label: "money" } };
    case "problem":
      return { text: t("aProblem"), link: { to: crop ? `/doctor?crop=${crop.id}` : "/doctor", label: "doctor" } };
    case "crop": {
      if (!crop) return { text: t("aCropAny"), link: { to: "/crops", label: "crops" } };
      const [a, b] = crop.days;
      const [low, high] = crop.ph;
      const season = crop.seasons.map((s) => t(s)).join(", ");
      return {
        text: t("aCrop", { crop: crop.name[lang], season, a, b, low, high }),
        link: { to: "/crops", label: "crops" },
      };
    }
    default:
      return { text: t("aUnknown") };
  }
}
