// Languages of the site. Every page lives under /<lang>/; "/" sends visitors to their language (functions/index.ts).
export const LANGS = ['fr', 'en', 'de', 'it'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en'; // for visitors whose browser asks for none of the four (and for crawlers)

export const LANG_META: Record<Lang, { name: string; html: string; og: string; intl: string }> = {
  fr: { name: 'Français', html: 'fr', og: 'fr_FR', intl: 'fr-FR' },
  en: { name: 'English', html: 'en', og: 'en_GB', intl: 'en-GB' },
  de: { name: 'Deutsch', html: 'de', og: 'de_DE', intl: 'de-DE' },
  it: { name: 'Italiano', html: 'it', og: 'it_IT', intl: 'it-IT' },
};

export const isLang = (s: string | undefined): s is Lang => !!s && (LANGS as readonly string[]).includes(s);
