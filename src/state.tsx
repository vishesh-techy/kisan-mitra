import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang } from "../shared/lang";
import type { Forecast } from "../shared/weather";
import { translator, type Translate } from "./i18n";
import { fetchForecast, type Place } from "./lib/api";
import { clearAll, load, save } from "./lib/storage";

interface SavedForecast {
  at: number;
  forecast: Forecast;
}

interface AppState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translate;
  place?: Place;
  setPlace: (place?: Place) => void;
  saved?: SavedForecast;
  weatherFailed: boolean;
  refresh: () => void;
  online: boolean;
  clearPhone: () => void;
}

const Context = createContext<AppState | null>(null);
export const useApp = () => useContext(Context)!;

const HOUR = 3_600_000;
const deviceLang = (): Lang => {
  const code = navigator.language.slice(0, 2);
  return code === "hi" || code === "pa" ? code : "en";
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => load("lang", deviceLang()));
  const [place, setPlaceState] = useState<Place | undefined>(() => load("place", undefined));
  const [saved, setSaved] = useState<SavedForecast | undefined>(() => load("forecast", undefined));
  const [weatherFailed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!place || !online) return;
    if (saved && Date.now() - saved.at < HOUR) return;
    let current = true;
    setFailed(false);
    fetchForecast(place).then(
      (forecast) => {
        if (!current) return;
        const next = { at: Date.now(), forecast };
        setSaved(next);
        save("forecast", next);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
    // `saved` is left out: a new forecast must not trigger another request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, online, attempt]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    save("lang", next);
  }, []);

  const setPlace = useCallback((next?: Place) => {
    // A forecast belongs to one place, so drop the old one with it.
    setSaved(undefined);
    save("forecast", undefined);
    setPlaceState(next);
    save("place", next);
  }, []);

  const clearPhone = useCallback(() => {
    setSaved(undefined);
    setPlaceState(undefined);
    clearAll();
  }, []);

  const value = useMemo<AppState>(
    () => ({
      lang, setLang, t: translator(lang), place, setPlace, saved, weatherFailed,
      refresh: () => setAttempt((n) => n + 1), online, clearPhone,
    }),
    [lang, setLang, place, setPlace, saved, weatherFailed, online, clearPhone],
  );
  return <Context value={value}>{children}</Context>;
}
