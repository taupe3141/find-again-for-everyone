import { describe, expect, it } from 'vitest';
import { ownSamples, rankHandwriting, removeLegacyNotices } from './handwriting';
import { makeSeedNotices } from './seed';
import type { HandSample } from './types';
const samples: HandSample[] = [
 { id: 'a', ownerId: 'student:a', cls: '1-2', name: 'A', image: 'image-a' },
 { id: 'b', ownerId: 'student:b', cls: '2-3', name: 'B', image: 'image-b' },
 { id: 'a2', ownerId: 'student:a', cls: '1-2', name: 'A', image: 'image-a2' },
 { id: 'old', name: 'Unattributed', image: 'image-old' },
];
const matches = [{ id:'a',score:70,reason:'' },{ id:'b',score:80,reason:'' },{ id:'a2',score:60,reason:'' }];
describe('handwriting candidate rules', () => {
 it('only shows sample images owned by the current person', () => {
   expect(ownSamples(samples,'student:a').map((s) => s.id)).toEqual(['a','a2']);
 });
 it('prioritizes the homeroom class with 20 rank points without changing similarity', () => {
   const ranked = rankHandwriting(matches,samples,'1-2');
   expect(ranked.map((r) => r.id)).toEqual(['a','b']);
   expect(ranked[0]?.score).toBe(70);
   expect(ranked[0]?.rank).toBe(90);
 });
 it('does not boost candidates for a special room', () => {
   expect(rankHandwriting(matches,samples,'p_gym').map((r) => r.id)).toEqual(['b','a']);
 });
 it('does not boost candidates when the place is unknown', () => {
   expect(rankHandwriting(matches,samples,'').map((r) => r.id)).toEqual(['b','a']);
 });
 it('uses only the best sample per person rather than accumulating scores', () => {
   const result=rankHandwriting(matches,samples,'');
   expect(result).toHaveLength(2); expect(result.find((r) => r.name === 'A')?.score).toBe(70);
 });
 it('does not use legacy samples with no owner for predictions', () => {
   expect(rankHandwriting([{id:'old',score:99,reason:''}],samples,'')).toEqual([]);
 });
});
describe('initial notifications', () => {
 it('starts with zero sample notices', () => { expect(makeSeedNotices()).toEqual([]); });
 it('removes the three old sample notices without removing genuine notices', () => {
   expect(removeLegacyNotices([{id:'n1'},{id:'n2'},{id:'n3'},{id:'real-posted'}])).toEqual([{id:'real-posted'}]);
 });
});
