import { DICTS, LANGS, type Lang } from "./index";
import { EXTRA, extraEn, extraJa, type TKey } from "./extra";

/** Find a string for a key: language dictionary → extra strings → English → Japanese. */
export function lookup(lang: Lang, key: TKey): string {
  const d = DICTS[lang] as Record<string, string | undefined>;
  const e = (EXTRA[lang] ?? {}) as Record<string, string | undefined>;
  return (
    d[key] ??
    e[key] ??
    (extraEn as Record<string, string | undefined>)[key] ??
    (extraJa as Record<string, string | undefined>)[key] ??
    key
  );
}

/** Same key in every language (used so a search hits whatever language the user types in). */
export function lookupAll(key: TKey): string[] {
  return LANGS.map((l) => lookup(l, key));
}
