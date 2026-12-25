import { Note, Page } from "../components";
import { useApp } from "../state";

const SCHEMES = [
  { id: "kcc", url: "https://www.jansamarth.in/" },
  { id: "pmfby", url: "https://pmfby.gov.in/" },
  { id: "pmkisan", url: "https://pmkisan.gov.in/" },
  { id: "shc", url: "https://soilhealth.dac.gov.in/" },
] as const;

export default function Money() {
  const { t } = useApp();
  return (
    <Page title={t("money")}>
      <Note tone="warn">{t("moneyNote")}</Note>
      <ul className="divide-y divide-line">
        {SCHEMES.map(({ id, url }) => (
          <li key={id} className="py-5">
            <h2>{t(id)}</h2>
            <p className="mt-1">{t(`${id}Do`)}</p>
            <a className="button-text mt-1 inline-flex items-center" href={url} target="_blank" rel="noreferrer"
              aria-label={`${t("visit")}: ${t(id)}`}>
              {t("visit")} ({new URL(url).host.replace("www.", "")})
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
