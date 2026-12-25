export const LANGS = ["en", "hi", "pa"] as const;
export type Lang = (typeof LANGS)[number];

/** One piece of text in every supported language. */
export type Text = Record<Lang, string>;

export const text = (en: string, hi: string, pa: string): Text => ({ en, hi, pa });
