import { useState, type FormEvent } from "react";
import { farmAlerts, type DayForecast, type Level } from "../../shared/weather";
import { ListenButton, Note, useTask } from "../components";
import { searchPlaces, type Place } from "../lib/api";
import { useApp } from "../state";

const LEVEL: Record<Level, string> = {
  good: "bg-leaf text-white",
  caution: "bg-mustard text-ink",
  danger: "bg-brick text-white",
};

export default function Today() {
  const { t, lang, place, setPlace, saved, weatherFailed, refresh } = useApp();
  if (!place) return <PlacePicker onPick={setPlace} />;

  if (!saved) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="font-bold">{place.name || t("myField")}</p>
        {weatherFailed ? <Note tone="error">{t("weatherFailed")}</Note> : <p role="status">{t("loading")}</p>}
        <div className="flex gap-3">
          {weatherFailed && <button className="button" onClick={refresh}>{t("retry")}</button>}
          <button className="button-plain" onClick={() => setPlace(undefined)}>{t("changePlace")}</button>
        </div>
      </div>
    );
  }

  const { forecast, at } = saved;
  const [main, ...others] = farmAlerts(forecast);
  const { temp, humidity, wind } = forecast.now;
  const time = new Date(at).toLocaleString(`${lang}-IN`, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const advice = t(`${main.code}Do`, { n: main.value });

  return (
    <>
      <section className={LEVEL[main.level]}>
        <div className="mx-auto max-w-2xl px-4 pt-5 pb-8">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-bold">{place.name || t("myField")}</p>
            <button className="min-h-11 shrink-0 underline underline-offset-4" onClick={() => setPlace(undefined)}>
              {t("changePlace")}
            </button>
          </div>
          <h1 className="mt-6 text-5xl leading-[1.1] sm:text-7xl">{t(main.code)}</h1>
          <p className="mt-4 max-w-prose text-xl">{advice}</p>
          <div className="mt-5">
            <ListenButton
              text={`${t(main.code)}. ${advice}`}
              className="min-h-12 rounded-md border-2 border-current px-5 font-bold"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-2xl px-4 py-6">
        {others.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-2">{t("alsoWatch")}</h2>
            <ul className="divide-y divide-line">
              {others.map((a) => (
                <li key={a.code} className="py-3">
                  <p className="font-bold">{t(a.code)}</p>
                  <p className="text-soft">{t(`${a.code}Do`, { n: a.value })}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <h2 className="mb-3">{t("nextDays")}</h2>
        <Week days={forecast.days} locale={`${lang}-IN`} />
        <p className="mt-4">
          {t("now", { temp: Math.round(temp), humidity: Math.round(humidity), wind: Math.round(wind) })}
        </p>
        <p className="mt-1 text-soft">
          {t("updated", { time })}. <a className="underline" href="https://open-meteo.com/">{t("weatherCredit")}</a>
        </p>
      </div>
    </>
  );
}

/** Five columns that fill with rain, so a wet day stands out without reading. */
function Week({ days, locale }: { days: DayForecast[]; locale: string }) {
  const scale = Math.max(20, ...days.map((d) => d.rain));
  return (
    <ol className="grid grid-cols-5 gap-1.5 text-center">
      {days.map((d) => (
        <li key={d.date}>
          <p className="font-bold">
            {new Date(`${d.date}T12:00`).toLocaleDateString(locale, { weekday: "short" })}
          </p>
          <div className="relative my-1 h-28 overflow-hidden rounded-sm bg-sprout">
            <div className="absolute inset-x-0 bottom-0 bg-[#7db4d1]" style={{ height: `${(d.rain / scale) * 100}%` }} />
            <p className="relative pt-2 text-xl font-bold">{Math.round(d.max)}°</p>
            <p className="relative">{Math.round(d.min)}°</p>
          </div>
          <p className="text-sm">{d.rain >= 0.5 ? `${Math.round(d.rain)} mm` : "0 mm"}</p>
        </li>
      ))}
    </ol>
  );
}

function PlacePicker({ onPick }: { onPick: (place: Place) => void }) {
  const { t } = useApp();
  const [name, setName] = useState("");
  const [results, setResults] = useState<Place[]>();
  const { busy, error, run } = useTask();

  function search(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) run(async () => setResults(await searchPlaces(name.trim())));
  }

  function locate() {
    run(async () => {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 15_000 }),
      );
      onPick({ name: "", lat: coords.latitude, lon: coords.longitude });
    }, t("noLocation"));
  }

  return (
    <>
      <section className="bg-mustard">
        <div className="mx-auto max-w-2xl px-4 py-10">
          <h1 className="text-5xl leading-[1.1] sm:text-7xl">{t("wherefield")}</h1>
          <p className="mt-4 max-w-prose text-xl">{t("whyPlace")}</p>
        </div>
      </section>
      <div className="mx-auto max-w-2xl px-4 py-6">
        <button className="button w-full sm:w-auto" onClick={locate} disabled={busy}>{t("useLocation")}</button>
        <form onSubmit={search} className="mt-6">
          <label htmlFor="village" className="mb-2 block font-bold">{t("village")}</label>
          <div className="flex gap-2">
            <input id="village" className="field" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="button-plain" disabled={busy}>{t("search")}</button>
          </div>
        </form>
        {busy && <p role="status" className="mt-4">{t("loading")}</p>}
        {error && <Note tone="error">{error}</Note>}
        {results?.length === 0 && <Note>{t("noPlace")}</Note>}
        <ul className="mt-3 divide-y divide-line">
          {results?.map((place) => (
            <li key={`${place.lat},${place.lon}`}>
              <button className="min-h-12 w-full py-3 text-left font-bold text-leaf" onClick={() => onPick(place)}>
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
