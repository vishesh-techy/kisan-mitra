export interface DayForecast {
  date: string;
  max: number;
  min: number;
  rain: number; // mm
  rainChance: number; // %
  wind: number; // km/h, highest of the day
}

export interface Forecast {
  now: { temp: number; humidity: number; wind: number };
  days: DayForecast[];
}

export type AlertCode =
  | "heavyRain"
  | "frost"
  | "heat"
  | "noSpray"
  | "holdWater"
  | "windySpray"
  | "fungus"
  | "goodDay";
export type Level = "danger" | "caution" | "good";
export interface FarmAlert {
  code: AlertCode;
  level: Level;
  /** Number shown inside the message, such as millimetres or degrees. */
  value: number;
}

/** Turn a forecast into things to do, most urgent first. Never empty. */
export function farmAlerts({ now, days }: Forecast): FarmAlert[] {
  const soon = days.slice(0, 2);
  const alerts: FarmAlert[] = [];
  const add = (code: AlertCode, level: Level, value: number) =>
    alerts.push({ code, level, value: Math.round(value) });
  if (soon.length === 0) return [{ code: "goodDay", level: "good", value: 0 }];

  const wettest = Math.max(...soon.map((d) => d.rain));
  const chance = Math.max(...soon.map((d) => d.rainChance));
  const totalRain = soon.reduce((sum, d) => sum + d.rain, 0);
  const hottest = Math.max(...soon.map((d) => d.max));
  const coldest = Math.min(...soon.map((d) => d.min));

  // 64.5 mm in a day is where the India Meteorological Department's
  // "heavy rain" category starts.
  if (wettest >= 64.5) add("heavyRain", "danger", wettest);
  if (coldest <= 4) add("frost", "danger", coldest);
  if (hottest >= 40) add("heat", "danger", hottest);
  if (wettest >= 5 || chance >= 60) add("noSpray", "caution", chance);
  if (totalRain >= 10) add("holdWater", "caution", totalRain);
  if (soon[0].wind >= 20) add("windySpray", "caution", soon[0].wind);
  if (now.humidity >= 85 && now.temp >= 10 && now.temp <= 30) add("fungus", "caution", now.humidity);
  if (alerts.length === 0) add("goodDay", "good", hottest);
  return alerts;
}

/** Convert an Open-Meteo response to the shape the app uses. */
export function parseOpenMeteo(json: any): Forecast {
  const d = json.daily;
  return {
    now: {
      temp: json.current.temperature_2m,
      humidity: json.current.relative_humidity_2m,
      wind: json.current.wind_speed_10m,
    },
    days: d.time.map((date: string, i: number) => ({
      date,
      max: d.temperature_2m_max[i],
      min: d.temperature_2m_min[i],
      rain: d.precipitation_sum[i] ?? 0,
      rainChance: d.precipitation_probability_max[i] ?? 0,
      wind: d.wind_speed_10m_max[i],
    })),
  };
}
