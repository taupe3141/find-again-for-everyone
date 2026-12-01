import { describe, expect, it } from "vitest";
import { findMatches, matchScore } from "./matching";
import type { Item } from "./types";

const base = { claims: 0, comments: [] as Item["comments"], date: "2026-11-10", note: { raw: "" } };
const lost: Item = { ...base, id: "L", kind: "lost", status: "searching", title: { raw: "青い水筒" }, category: "bottle", place: { raw: "2-3" } };
const found: Item = { ...base, id: "F", kind: "found", status: "storing", title: { raw: "青い水筒（サーモス）" }, category: "bottle", place: { raw: "2-3" } };
const other: Item = { ...base, id: "O", kind: "found", status: "storing", title: { raw: "黒い傘" }, category: "umbrella", place: { k: "p_gym" } };

describe("lost ↔ found matching", () => {
  it("a found item with same category, place and name matches a lost request", () => {
    expect(findMatches(lost, [lost, found, other]).map((m) => m.item.id)).toEqual(["F"]);
  });
  it("works in the other direction too", () => {
    expect(findMatches(found, [lost, found]).map((m) => m.item.id)).toEqual(["L"]);
  });
  it("unrelated items score below the threshold", () => {
    expect(matchScore(lost, other)).toBeLessThan(50);
  });
  it("returned items are not suggested", () => {
    expect(findMatches(lost, [{ ...found, status: "returned" }])).toEqual([]);
  });
});
