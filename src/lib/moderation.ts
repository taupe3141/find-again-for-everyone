import { normalize } from "./search";

/** Words that stop a comment (bullying / insults / violence). Compared after normalize(), so katakana = hiragana. */
export const NG_WORDS = [
  "しね", "死ね", "ころす", "殺す", "きもい", "気持ち悪い", "うざい", "ばか", "馬鹿", "あほ", "ぶす", "でぶ", "消えろ", "きえろ",
  "kill", "stupid", "idiot", "ugly", "shut up", "fuck", "shit",
];
/** At most this many comments per window, and at least MIN_GAP between two. */
export const RATE_MAX = 3;
export const RATE_WINDOW_MS = 60_000;
export const MIN_GAP_MS = 10_000;

export type ModResult = "ok" | "ng_word" | "too_fast" | "duplicate";

export function checkComment(text: string, myRecent: { text: string; at: number }[], now: number): ModResult {
  const n = normalize(text).replace(/\s+/g, " ");
  const squashed = n.replace(/[\s・.、。!！?？ー~〜]/g, "");
  if (NG_WORDS.some((w) => { const nw = normalize(w); return n.includes(nw) || squashed.includes(nw.replace(/\s/g, "")); })) return "ng_word";
  const inWindow = myRecent.filter((c) => now - c.at < RATE_WINDOW_MS);
  if (inWindow.some((c) => normalize(c.text).trim() === n.trim())) return "duplicate";
  const last = myRecent.length ? Math.max(...myRecent.map((c) => c.at)) : -Infinity;
  if (now - last < MIN_GAP_MS || inWindow.length >= RATE_MAX) return "too_fast";
  return "ok";
}
