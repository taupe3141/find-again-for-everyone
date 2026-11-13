import { normalize, variants } from "./search";
import type { Item } from "./types";

/** Score needed before we tell anyone "this looks similar". */
export const MATCH_THRESHOLD = 50;

function bigrams(s: string): Set<string> {
  const t = normalize(s).replace(/[\s、。・()（）]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}
function textSim(a: Item, b: Item): number {
  let best = 0;
  for (const x of variants(a.title)) for (const y of variants(b.title)) {
    const A = bigrams(x), B = bigrams(y);
    if (!A.size || !B.size) continue;
    let inter = 0;
    A.forEach((g) => { if (B.has(g)) inter++; });
    best = Math.max(best, inter / Math.min(A.size, B.size));
  }
  return best;
}
const placeKey = (i: Item) => ("raw" in i.place ? normalize(i.place.raw) : i.place.k);

/** 0–100: same category 40, same place 20, title words up to 40. */
export function matchScore(a: Item, b: Item): number {
  let s = 0;
  if (a.category === b.category && a.category !== "other") s += 40;
  if (placeKey(a) === placeKey(b)) s += 20;
  s += Math.round(textSim(a, b) * 40);
  return Math.min(100, s);
}

/** Items of the opposite kind ("lost" ↔ "found") that are still open and look similar, best first. */
export function findMatches(target: Item, items: Item[]): { item: Item; score: number }[] {
  const want = target.kind === "lost" ? "found" : "lost";
  return items
    .filter((i) => i.id !== target.id && i.kind === want && i.status !== "returned")
    .map((item) => ({ item, score: matchScore(target, item) }))
    .filter((m) => m.score >= MATCH_THRESHOLD)
    .sort((x, y) => y.score - x.score);
}
