// One entry point for everything that depends on the language: interface text and grammar (t), data-driven prose.
import type { Lang } from './langs';
import { fr, type Dict } from './fr';
import { en } from './en';
import { de } from './de';
import { it } from './it';
import { prose as proseFr } from './prose/fr';
import { prose as proseEn } from './prose/en';
import { prose as proseDe } from './prose/de';
import { prose as proseIt } from './prose/it';
import type { Prose } from './prose/common';

const DICTS: Record<Lang, Dict> = { fr, en, de, it };
const PROSE: Record<Lang, Prose> = { fr: proseFr, en: proseEn, de: proseDe, it: proseIt };

export const T = (lang: Lang): Dict => DICTS[lang];
export const proseOf = (lang: Lang): Prose => PROSE[lang];
export { LANGS, LANG_META, DEFAULT_LANG, isLang, type Lang } from './langs';
export type { Dict };
