import bottle from "@/assets/item-bottle.jpg";
import pencil from "@/assets/item-pencilcase.jpg";
import umbrella from "@/assets/item-umbrella.jpg";
import cap from "@/assets/item-cap.jpg";
import recorder from "@/assets/item-recorder.jpg";
import bag from "@/assets/item-bag.jpg";
import type { Item, Notice } from "./types";

export const IMAGES: Record<string, string> = { bottle, pencil, umbrella, cap, recorder, bag };

export const SEED_ITEMS: Item[] = [
  {
    id: "f1",
    kind: "found",
    title: { k: "s_bottle" },
    category: "bottle",
    place: { k: "p_gym" },
    note: { k: "n_bottle" },
    date: "2026-11-06",
    imageKey: "bottle",
    handwriting: "Jamie",
    status: "storing",
    comments: [],
  },
  {
    id: "f2",
    kind: "found",
    title: { k: "s_pencil" },
    category: "stationery",
    place: { k: "p_library" },
    note: { k: "n_pencil" },
    date: "2026-11-05",
    imageKey: "pencil",
    handwriting: "3-2 さとう",
    status: "storing",
    comments: [{ id: "c2", text: { k: "c_2" }, by: "friend", date: "2026-11-06" }],
  },
  {
    id: "f3",
    kind: "found",
    title: { k: "s_umbrella" },
    category: "umbrella",
    place: { k: "p_lockers" },
    note: { k: "n_umbrella" },
    date: "2026-11-02",
    imageKey: "umbrella",
    status: "storing",
    comments: [],
  },
  {
    id: "f4",
    kind: "found",
    title: { k: "s_cap" },
    category: "clothing",
    place: { k: "p_yard" },
    note: { k: "n_cap" },
    date: "2026-10-28",
    imageKey: "cap",
    handwriting: "4年1組 たなか",
    status: "pending",
    comments: [],
  },
  {
    id: "f5",
    kind: "found",
    title: { k: "s_recorder" },
    category: "music",
    place: { k: "p_music" },
    note: { k: "n_recorder" },
    date: "2026-10-20",
    imageKey: "recorder",
    handwriting: "やまだ ゆい",
    status: "returned",
    comments: [],
  },
  {
    id: "l1",
    kind: "lost",
    title: { k: "s_bag" },
    category: "bag",
    place: { k: "p_hall" },
    note: { k: "n_bag" },
    date: "2026-11-06",
    imageKey: "bag",
    status: "searching",
    mine: true,
    comments: [{ id: "c1", text: { k: "c_1" }, by: "friend", date: "2026-11-07" }],
  },
  {
    id: "l2",
    kind: "lost",
    title: { k: "s_sharpener" },
    category: "stationery",
    place: { k: "p_class" },
    note: { k: "n_sharpener" },
    date: "2026-11-04",
    status: "searching",
    comments: [],
  },
];

export const SEED_NOTICES: Notice[] = [
  { id: "n1", type: "comment", itemId: "l1", date: "2026-11-07", read: false },
  { id: "n2", type: "match", itemId: "f1", date: "2026-11-06", read: false },
  { id: "n3", type: "deadline", date: "2026-11-01", read: true },
];
