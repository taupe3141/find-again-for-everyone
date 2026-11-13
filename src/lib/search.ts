import { lookupAll } from "./i18n/lookup";
import type { TKey } from "./i18n/extra";
import type { Item, LocText } from "./types";

export const FILTERS = ["all", "found", "lost", "whose", "valuable"] as const;
export type Filter = (typeof FILTERS)[number];

const RUBY_RE = /\{([^|{}]+)\|([^{}]+)\}/g;

/** Lowercase, full-width → half-width, katakana → hiragana so "イヤホン" = "いやほん". */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

export function variants(t: LocText): string[] {
  if ("raw" in t) return [t.raw];
  return lookupAll(t.k).flatMap((s) => [s.replace(RUBY_RE, "$1"), s.replace(RUBY_RE, "$2")]);
}

function haystack(item: Item): string {
  const parts = [
    ...variants(item.title),
    ...variants(item.place),
    ...variants(item.note),
    ...variants({ k: `cat_${item.category}` as TKey }),
    item.handwriting ?? "",
  ];
  return normalize(parts.join(" "));
}

export function matchesFilter(item: Item, f: Filter): boolean {
  switch (f) {
    case "found":
      return item.kind === "found";
    case "lost":
      return item.kind === "lost";
    case "whose":
      return !!item.whose;
    case "valuable":
      return !!item.valuable;
    default:
      return true;
  }
}

/** Space-separated AND search (half- or full-width spaces), newest first. */
export function searchItems(items: Item[], query: string, filter: Filter = "all", category?: string): Item[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return items
    .filter((it) => matchesFilter(it, filter))
    .filter((it) => !category || it.category === category)
    .filter((it) => {
      if (!words.length) return true;
      const h = haystack(it);
      return words.every((w) => h.includes(w));
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
