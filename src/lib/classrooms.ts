/** Homerooms 1-1 … 3-7 (3 grades × 7 classes). Stored as plain text so they read the same in every language. */
export const GRADES = [1, 2, 3] as const;
export const CLASS_NUMS = [1, 2, 3, 4, 5, 6, 7] as const;
export const CLASSROOMS: string[] = GRADES.flatMap((g) => CLASS_NUMS.map((c) => `${g}-${c}`));

/** Special rooms and other spots (dictionary keys, translated in every language). Shared by post, search and shelves. */
export const SPECIAL_PLACES = [
  "p_gym",
  "p_budokan",
  "p_ground1",
  "p_ground2",
  "p_corridor",
  "p_cafeteria",
  "p_musichall",
  "p_library",
  "p_study",
  "p_toilet",
] as const;
export type SpecialPlace = (typeof SPECIAL_PLACES)[number];

export function isSpecialPlace(v: string): v is SpecialPlace {
  return (SPECIAL_PLACES as readonly string[]).includes(v);
}

/** Where things are kept. Staff-room shelves are Japanese text; classrooms and special places can hold items temporarily. */
export const SHELVES: string[] = ["職員室 棚A", "職員室 棚B", "職員室 棚C", "職員室 金庫", "保健室前BOX", ...CLASSROOMS, ...SPECIAL_PLACES];

/** Show a shelf value in the current language (special places are dictionary keys). */
export function shelfLabel(shelf: string, ts: (k: SpecialPlace) => string): string {
  return isSpecialPlace(shelf) ? ts(shelf) : shelf;
}
