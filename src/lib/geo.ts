export type Sea =
  | 'manche' | 'atlantique' | 'mer-du-nord' | 'mer-baltique' | 'mer-de-norvege' | 'mer-d-irlande'
  | 'mediterranee' | 'adriatique' | 'mer-egee' | 'mer-ionienne' | 'mer-tyrrhenienne' | 'mer-noire';

// Sea names in each language: src/i18n/places.ts (SEA_FORMS).

// Sub-seas that are part of the Mediterranean: their spots also appear on the Mediterranean page.
export const PARENT_SEA: Partial<Record<Sea, Sea>> = {
  'adriatique': 'mediterranee',
  'mer-egee': 'mediterranee',
  'mer-ionienne': 'mediterranee',
  'mer-tyrrhenienne': 'mediterranee',
};

// Seas where tides are large enough to be worth a dedicated page.
export const TIDAL_SEAS: Sea[] = ['manche', 'atlantique', 'mer-du-nord', 'mer-de-norvege', 'mer-d-irlande'];

export function slugify(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
