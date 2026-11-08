import { describe, expect, it } from "vitest";
import { daysUntilDeadline, storageDeadline } from "./deadline";

describe("storage deadline (March 31 of the school year)", () => {
  it("in November 2026 the deadline is March 31, 2027", () => {
    const d = storageDeadline(new Date(2026, 10, 8));
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2027, 3, 31]);
  });

  it("in February the deadline is March 31 of the same year", () => {
    const d = storageDeadline(new Date(2027, 1, 10));
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2027, 3, 31]);
  });

  it("from April 1 the deadline moves to next year's March 31", () => {
    const d = storageDeadline(new Date(2027, 3, 1));
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2028, 3, 31]);
  });

  it("counts remaining days", () => {
    expect(daysUntilDeadline(new Date(2027, 2, 31))).toBe(0);
    expect(daysUntilDeadline(new Date(2027, 2, 1))).toBe(30);
  });
});
