// Search results cut titles past ~60 characters and descriptions past ~155: pick the first wording that fits,
// most complete first. The last one is used even when too long (it is the shortest we have).
export const TITLE_MAX = 60;
export const DESC_MAX = 155;
export const fit = (max: number, ...variants: (string | false | null | undefined)[]): string => {
  const v = variants.filter((x): x is string => !!x);
  return v.find((x) => x.length <= max) ?? v.reduce((a, b) => (b.length < a.length ? b : a));
};
export const title = (...v: (string | false | null | undefined)[]) => fit(TITLE_MAX, ...v);
export const desc = (...v: (string | false | null | undefined)[]) => fit(DESC_MAX, ...v);
