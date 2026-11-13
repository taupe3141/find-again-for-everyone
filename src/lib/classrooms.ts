/** Homerooms 1-1 … 3-7 (3 grades × 7 classes). Stored as plain text so they read the same in every language. */
export const GRADES = [1, 2, 3] as const;
export const CLASS_NUMS = [1, 2, 3, 4, 5, 6, 7] as const;
export const CLASSROOMS: string[] = GRADES.flatMap((g) => CLASS_NUMS.map((c) => `${g}-${c}`));

/** Where the staff room keeps things. Classrooms are included because items may be kept in a homeroom. */
export const SHELVES = ["職員室 棚A", "職員室 棚B", "職員室 棚C", "職員室 金庫", "保健室前BOX", ...CLASSROOMS];
