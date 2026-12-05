import type { TKey } from "./i18n/extra";

/** Text that is either a dictionary key (seed data) or what a user typed. */
export type LocText = { k: TKey } | { raw: string };

export const CATEGORIES = [
  "electronics",
  "card",
  "stationery",
  "clothing",
  "bottle",
  "bag",
  "umbrella",
  "music",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export { SPECIAL_PLACES as PLACES } from "./classrooms";
export type { SpecialPlace as PlaceKey } from "./classrooms";

export const STORED_AT = ["staff", "spot", "self", "other"] as const;
export type StoredAt = (typeof STORED_AT)[number];

export type ItemKind = "found" | "lost";
export type ItemStatus = "storing" | "pending" | "returned" | "searching";

export type Comment = {
  id: string;
  text: LocText;
  by: "me" | "friend";
  date: string;
  author?: Person | undefined;
  at?: number | undefined;
  hidden?: boolean | undefined;
};

export type Role = "student" | "teacher";
/** A logged-in person. Prototype login: class + name, no password for students. */
export type Person = { id: string; name: string; cls: string; role: Role };

export type Item = {
  id: string;
  kind: ItemKind;
  title: LocText;
  category: Category;
  place: LocText;
  note: LocText;
  date: string;
  imageKey?: string | undefined;
  imageData?: string | undefined;
  handwriting?: string | undefined;
  status: ItemStatus;
  mine?: boolean | undefined;
  /** No owner name: shown on the "Whose is this?" board. */
  whose?: boolean | undefined;
  /** Wallet, phone, ID etc.: photo is blurred and pickup needs a question. */
  valuable?: boolean | undefined;
  quiz?: string | undefined;
  claims: number;
  claimedByMe?: boolean | undefined;
  comments: Comment[];
  /** Teacher-only fields. */
  finder?: Person | undefined;
  /** Who posted a lost request. */
  ownerId?: string | undefined;
  /** Who posted a lost request (teacher-only). */
  owner?: Person | undefined;
  /** Name written on the item, if any (teacher-only). */
  nameOnItem?: string | undefined;
  quizAnswer?: string | undefined;
  shelf?: string | undefined;
  /** Where the finder left it right after posting. */
  storedAt?: StoredAt | undefined;
  storedNote?: string | undefined;
  claimants?: Person[] | undefined;
  returnedTo?: Person | undefined;
  returnedOn?: string | undefined;
  matchScore?: number | undefined;
};

export type NoticeType = "match" | "matchFound" | "deadline" | "comment" | "claim" | "posted";

export type Notice = {
  id: string;
  type: NoticeType;
  itemId?: string | undefined;
  date: string;
  read: boolean;
  /** Who should see it; missing = everyone (seed notices). */
  to?: string | undefined;
  score?: number | undefined;
};

export type HandSample = { id: string; name: string; image: string; ownerId?: string; cls?: string };

export type TextSize = "s" | "m" | "l";
export const TEXT_SIZE_PX: Record<TextSize, number> = { s: 14, m: 16, l: 19 };
