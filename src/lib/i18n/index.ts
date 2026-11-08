import { ja, type Dict, type DictKey } from "./ja";
import { en } from "./en";
import { zh } from "./zh";
import { es } from "./es";
import { tl } from "./tl";
import { vi } from "./vi";
import { pt } from "./pt";
import { ko } from "./ko";

export type { DictKey };

export const LANGS = ["ja", "en", "zh", "es", "tl", "vi", "pt", "ko"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_LABELS: Record<Lang, string> = {
  ja: "日本語",
  en: "English",
  zh: "中文",
  es: "Español",
  tl: "Tagalog",
  vi: "Tiếng Việt",
  pt: "Português",
  ko: "한국어",
};

/** BCP-47 tags used for the html lang attribute and date formatting. */
export const LANG_LOCALE: Record<Lang, string> = {
  ja: "ja-JP",
  en: "en-US",
  zh: "zh-CN",
  es: "es-ES",
  tl: "fil-PH",
  vi: "vi-VN",
  pt: "pt-BR",
  ko: "ko-KR",
};

export const DICTS: Record<Lang, Dict> = { ja, en, zh, es, tl, vi, pt, ko };

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

/** Replace %var% placeholders. */
export function fill(text: string, vars?: Record<string, string | number>) {
  if (!vars) return text;
  return text.replace(/%(\w+)%/g, (_, k: string) => String(vars[k] ?? ""));
}

const RUBY_RE = /\{([^|{}]+)\|([^{}]+)\}/g;

/** Strip furigana markup: "{漢字|かんじ}" -> "漢字". */
export function stripRuby(text: string) {
  return text.replace(RUBY_RE, "$1");
}

export type RubyPart = { base: string; ruby?: string };

/** Split a string with furigana markup into plain / ruby parts. */
export function parseRuby(text: string): RubyPart[] {
  const parts: RubyPart[] = [];
  let last = 0;
  for (const m of text.matchAll(RUBY_RE)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ base: text.slice(last, i) });
    parts.push({ base: m[1] ?? "", ruby: m[2] ?? "" });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ base: text.slice(last) });
  return parts;
}
