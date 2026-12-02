import { describe, expect, it } from "vitest";
import { searchItems } from "./search";
import { makeSeedItems } from "./seed";

describe("free-word search", () => {
  const items = makeSeedItems();

  it("'イヤホン 体育館' (space separated, both words) finds the earphones from the gym", () => {
    expect(searchItems(items, "イヤホン 体育館").map((i) => i.id)).toEqual(["f6"]);
  });

  it("hiragana reading 'たいいくかん' hits items whose place is written in kanji", () => {
    expect(searchItems(items, "たいいくかん").map((i) => i.id)).toEqual(["f6", "f1"]);
  });

  it("full-width space works as a separator", () => {
    expect(searchItems(items, "イヤホン　体育館").map((i) => i.id)).toEqual(["f6"]);
  });

  it("the 'no name' filter only shows items on the Whose is this? board", () => {
    expect(searchItems(items, "", "whose").every((i) => i.whose)).toBe(true);
    expect(searchItems(items, "", "whose").map((i) => i.id)).toEqual(["w1", "f1", "f3"]);
  });

  it("place filter keeps only items found at that place", () => {
    expect(searchItems(items, "", "all", undefined, "p_gym").map((i) => i.id)).toEqual(["f6", "f1"]);
  });
});
