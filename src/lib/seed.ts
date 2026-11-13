import bottle from "@/assets/item-bottle.jpg";
import pencil from "@/assets/item-pencilcase.jpg";
import umbrella from "@/assets/item-umbrella.jpg";
import cap from "@/assets/item-cap.jpg";
import recorder from "@/assets/item-recorder.jpg";
import bag from "@/assets/item-bag.jpg";
import type { Item, Notice } from "./types";

export const IMAGES: Record<string, string> = { bottle, pencil, umbrella, cap, recorder, bag };

export function makeSeedItems(): Item[] {
  return [
    { id: "f6", kind: "found", title: { k: "s_earphones" }, category: "electronics", place: { k: "p_gym" }, note: { k: "n_earphones" }, date: "2026-11-08", status: "storing", valuable: true, quiz: "ケースのステッカーは何の柄？", quizAnswer: "カエル", shelf: "職員室 金庫", finder: { id: "student:2-4:鈴木 りく", name: "鈴木 りく", cls: "2-4", role: "student" }, claims: 1, comments: [] },
    { id: "w1", kind: "found", title: { k: "s_quiz" }, category: "stationery", place: { k: "p_class" }, note: { k: "n_quiz" }, date: "2026-11-07", status: "storing", whose: true, handwriting: "x² − 5x + 6 = 0", claims: 2, comments: [{ id: "c3", text: { k: "c_3" }, by: "friend", date: "2026-11-08" }] },
    { id: "f1", kind: "found", title: { k: "s_bottle" }, category: "bottle", place: { k: "p_gym" }, note: { k: "n_bottle" }, date: "2026-11-06", imageKey: "bottle", status: "storing", shelf: "職員室 棚A", whose: true, claims: 0, comments: [] },
    { id: "f2", kind: "found", title: { k: "s_pencil" }, category: "stationery", place: { k: "p_library" }, note: { k: "n_pencil" }, date: "2026-11-05", imageKey: "pencil", handwriting: "2-3 さとう", status: "storing", claims: 0, comments: [{ id: "c2", text: { k: "c_2" }, by: "friend", date: "2026-11-06" }] },
    { id: "f7", kind: "found", title: { k: "s_idcard" }, category: "card", place: { k: "p_hall" }, note: { k: "n_idcard" }, date: "2026-11-04", status: "pending", valuable: true, quiz: "定期入れの色は？", quizAnswer: "紺色", shelf: "職員室 金庫", finder: { id: "student:1-2:高橋 そら", name: "高橋 そら", cls: "1-2", role: "student" }, claims: 0, comments: [] },
    { id: "f3", kind: "found", title: { k: "s_umbrella" }, category: "umbrella", place: { k: "p_lockers" }, note: { k: "n_umbrella" }, date: "2026-11-02", imageKey: "umbrella", status: "storing", shelf: "職員室 棚C", whose: true, claims: 0, comments: [] },
    { id: "l1", kind: "lost", title: { k: "s_bag" }, category: "bag", place: { k: "p_hall" }, note: { k: "n_bag" }, date: "2026-11-06", imageKey: "bag", status: "searching", mine: true, claims: 0, comments: [{ id: "c1", text: { k: "c_1" }, by: "friend", date: "2026-11-07" }] },
    { id: "l2", kind: "lost", title: { k: "s_sharpener" }, category: "stationery", place: { k: "p_class" }, note: { k: "n_sharpener" }, date: "2026-11-04", status: "searching", claims: 0, comments: [] },
  ];
}

export function makeSeedNotices(): Notice[] {
  return [
    { id: "n1", type: "comment", itemId: "l1", date: "2026-11-07", read: false },
    { id: "n2", type: "match", itemId: "f1", date: "2026-11-06", read: false },
    { id: "n3", type: "deadline", date: "2026-11-01", read: true },
  ];
}
