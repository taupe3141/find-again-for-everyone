import type { DictKey } from "./i18n";

/** Text that is either a dictionary key (seed data) or what a user typed. */
export type LocText = { k: DictKey } | { raw: string };

export const CATEGORIES = [
  "stationery",
  "clothing",
  "bottle",
  "bag",
  "umbrella",
  "music",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PLACES = ["p_gym", "p_library", "p_lockers", "p_yard", "p_music", "p_hall", "p_class"] as const;
export type PlaceKey = (typeof PLACES)[number];

export type ItemKind = "found" | "lost";
export type ItemStatus = "storing" | "pending" | "returned" | "searching";

export type Comment = {
  id: string;
  text: LocText;
  by: "me" | "friend";
  date: string;
};

export type Item = {
  id: string;
  kind: ItemKind;
  title: LocText;
  category: Category;
  place: LocText;
  note: LocText;
  date: string;
  imageKey?: string;
  imageData?: string;
  handwriting?: string;
  status: ItemStatus;
  mine?: boolean;
  comments: Comment[];
};

export type NoticeType = "match" | "deadline" | "comment" | "claim" | "posted";

export type Notice = {
  id: string;
  type: NoticeType;
  itemId?: string;
  date: string;
  read: boolean;
};

export type TextSize = "s" | "m" | "l";
export const TEXT_SIZE_PX: Record<TextSize, number> = { s: 14, m: 16, l: 19 };
