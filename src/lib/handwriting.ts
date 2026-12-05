import { CLASSROOMS } from './classrooms';
import type { HandSample } from './types';

export function ownSamples(samples: HandSample[], userId: string): HandSample[] {
  return samples.filter((s) => s.ownerId === userId);
}
export function removeLegacyNotices<T extends { id: string }>(notices: T[]): T[] {
  return notices.filter((n) => !['n1', 'n2', 'n3'].includes(n.id));
}
export type ScoredHandwriting = { id: string; score: number; reason: string };
export function rankHandwriting(matches: ScoredHandwriting[], samples: HandSample[], place: string) {
  const grouped = new Map<string, ScoredHandwriting & { name: string; cls: string; sameClass: boolean; rank: number }>();
  for (const m of matches) {
    const s = samples.find((sample) => sample.id === m.id);
    if (!s?.ownerId) continue;
    const sameClass = CLASSROOMS.includes(place) && s.cls === place;
    const score = Math.max(0, Math.min(100, m.score));
    const previous = grouped.get(s.ownerId);
    // Use the best sample per person, not the sum: registering more does not inflate similarity.
    if (previous && previous.score >= score) continue;
    grouped.set(s.ownerId, { ...m, score, name: s.name, cls: s.cls ?? '', sameClass, rank: score + (sameClass ? 20 : 0) });
  }
  return [...grouped.values()].sort((a, b) => b.rank - a.rank);
}
