import { useEffect, useMemo, useState } from "react";
import { findCrop } from "../../shared/crops";
import { Note, Page } from "../components";
import { pricesFor } from "../lib/answer";
import { fetchPrices, type PriceFile } from "../lib/api";
import { useApp } from "../state";

const MAX_ROWS = 100;
const rupees = (n: number) => n.toLocaleString("en-IN");

export default function Prices() {
  const { t, lang } = useApp();
  const [file, setFile] = useState<PriceFile>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => void fetchPrices().then(setFile, () => setFailed(true)), []);

  const rows = useMemo(() => {
    const all = file?.rows ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, MAX_ROWS);
    // "गेहूँ" has to find rows whose commodity is written "Wheat".
    const crop = findCrop(q);
    const byCrop = crop ? pricesFor(crop, all) : [];
    const byText = all.filter((r) => `${r.commodity} ${r.market} ${r.state}`.toLowerCase().includes(q));
    return [...new Set([...byCrop, ...byText])].sort((a, b) => b.modal - a.modal).slice(0, MAX_ROWS);
  }, [file, query]);

  return (
    <Page title={t("prices")}>
      {failed && <Note tone="error">{t("pricesFailed")}</Note>}
      {!file && !failed && <p role="status">{t("loading")}</p>}
      {file && (
        <>
          {file.sample ? (
            <Note tone="warn">{t("samplePrices")}</Note>
          ) : (
            file.updated && (
              <p className="mb-4 text-soft">
                {t("pricesFrom", { date: new Date(file.updated).toLocaleDateString(`${lang}-IN`, { dateStyle: "medium" }) })}
              </p>
            )
          )}
          <input type="search" className="field" aria-label={t("priceSearch")} placeholder={t("priceSearch")}
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <p className="mt-5 text-right text-soft">{t("perQuintal")}</p>
          {rows.length === 0 && <p>{t("noPrices")}</p>}
          <ul className="divide-y divide-line border-y border-line">
            {rows.map((r, i) => (
              <li key={i} className="flex items-baseline justify-between gap-4 py-3">
                <div>
                  <p className="font-bold">{r.commodity}</p>
                  <p className="text-soft">{r.market}, {r.state}{r.date && ` (${r.date})`}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-xl font-bold">{rupees(r.modal)}</p>
                  <p className="text-soft">{t("range", { a: rupees(r.min), b: rupees(r.max) })}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
