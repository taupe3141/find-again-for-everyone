import { describe, expect, it } from "vitest";
import { checkComment, MIN_GAP_MS } from "./moderation";

describe("comment guard", () => {
  it("blocks insults even in katakana or with spaces", () => {
    expect(checkComment("お前キモい", [], 0)).toBe("ng_word");
    expect(checkComment("し ね", [], 0)).toBe("ng_word");
  });
  it("allows a normal comment", () => {
    expect(checkComment("体育館で見たよ！", [], 0)).toBe("ok");
  });
  it("needs 10 seconds between comments", () => {
    expect(checkComment("あった", [{ text: "前", at: 0 }], MIN_GAP_MS - 1)).toBe("too_fast");
    expect(checkComment("あった", [{ text: "前", at: 0 }], MIN_GAP_MS)).toBe("ok");
  });
  it("allows at most 3 comments per minute", () => {
    const r = [{ text: "a", at: 0 }, { text: "b", at: 15_000 }, { text: "c", at: 30_000 }];
    expect(checkComment("d", r, 45_000)).toBe("too_fast");
    expect(checkComment("d", r, 61_000)).toBe("ok");
  });
  it("blocks posting the same text twice in a row", () => {
    expect(checkComment("見たよ", [{ text: "見たよ", at: 0 }], 20_000)).toBe("duplicate");
  });
});
