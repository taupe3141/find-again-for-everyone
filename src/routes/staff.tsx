import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FolderPlus,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Printer,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import kaeru from "@/assets/kaeru.png";
import { CATEGORY_ICON, ItemImage, PageTitle, StatusBadge } from "@/components/okaeri/bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS, shelfLabel } from "@/lib/classrooms";
import type { Item, Person } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "落とし物台帳（先生用） — OKAERI" },
      { name: "description", content: "先生用：落とし物の一括管理、保管場所の割り当て、検索、返却完了記録、CSV・印刷出力。" },
      { property: "og:title", content: "落とし物台帳（先生用） — OKAERI" },
      { property: "og:description", content: "先生用の落とし物管理台帳画面。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

const who = (p?: { cls: string; name: string }) => (p ? `${p.cls} ${p.name}` : null);

// 先生用ウォークスルーのステップ定義
const STAFF_STEPS = [
  {
    title: "落とし物台帳へようこそ！ケロ",
    desc: "校内のすべての落とし物の状態や保管場所を一元管理できます。先生モードでは貴重品写真も鮮明に点検できます。",
    highlight: "まずは校内の保管状況と全体の流れをつかもう！",
  },
  {
    title: "キーワード検索 & カード・一覧表の切替",
    desc: "生徒から「水筒届いてませんか？」と聞かれたら、検索窓から即座に絞り込み！カード表示と一覧表（テーブル）もワンタップで切り替えられます。",
    highlight: "一気に確認したいときは一覧表、画像を大きく見たいときはカードが便利！",
  },
  {
    title: "保管棚の管理 & 割り当て",
    desc: "落とし物の保管棚（職員室A棚、金庫など）を登録します。『⚙️ 棚・場所の管理』ボタンから学校独自の棚や教室も自由に追加・削除できます。",
    highlight: "棚未設定のものを優先して確認しよう！",
  },
  {
    title: "返却完了の記録 & CSV・印刷",
    desc: "生徒へ返却したら『返却を記録』で受取人を残せます。学期末点検や保管期限（3月31日）の提出用には、印刷やCSV出力が使えます。",
    highlight: "これで先生側の管理はバッチリです！",
  },
];

// 先生用ウォークスルーモーダル
function StaffWalkthroughDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);

  const handleClose = () => {
    onClose();
    setStep(0);
  };

  const handleNext = () => {
    if (step < STAFF_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  const current = STAFF_STEPS[step]!;
  const isLast = step === STAFF_STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto rounded-3xl border border-border bg-card p-0 shadow-soft">
        <div className="sticky top-0 z-10 border-b border-border/50 bg-primary/10 px-6 pb-4 pt-6 backdrop-blur-xs">
          <div className="flex items-center gap-3">
            <img src={kaeru} alt="カエル先生" className="size-12 shrink-0 object-contain" />
            <div>
              <p className="text-xs font-bold text-primary">
                先生用クイックガイド（{step + 1}/{STAFF_STEPS.length}）
              </p>
              <DialogTitle className="text-base font-bold text-ink">{current.title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className="sr-only">{current.desc}</DialogDescription>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm leading-relaxed text-ink">{current.desc}</p>

          {/* Step 0: 台帳ステータスサマリー見本 */}
          {step === 0 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                <span className="flex items-center gap-1 text-primary">
                  <ClipboardList className="size-3.5" aria-hidden />
                  <span>校内落とし物ステータス</span>
                </span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">先生専用</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl border border-primary/20 bg-card p-2 shadow-2xs">
                  <p className="text-[10px] font-bold text-muted-foreground">保管中</p>
                  <p className="text-base font-extrabold text-primary">
                    8<span className="text-[10px] font-normal text-muted-foreground">件</span>
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-2 shadow-2xs">
                  <p className="text-[10px] font-bold text-muted-foreground">捜索願</p>
                  <p className="text-base font-extrabold text-amber-600">
                    3<span className="text-[10px] font-normal text-muted-foreground">件</span>
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-2 shadow-2xs">
                  <p className="text-[10px] font-bold text-muted-foreground">返却完了</p>
                  <p className="text-base font-extrabold text-muted-foreground">
                    24<span className="text-[10px] font-normal text-muted-foreground">件</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-card px-2.5 py-1.5 text-[11px]">
                <span className="flex items-center gap-1.5 text-ink">
                  <Shield className="size-3.5 text-primary" aria-hidden />
                  <span>貴重品写真の鮮明閲覧</span>
                </span>
                <span className="text-[10px] font-bold text-primary">有効（先生権限）</span>
              </div>
            </div>
          )}

          {/* Step 1: 検索 & 表示切替のミニチュアUI */}
          {step === 1 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              <div className="flex items-center gap-1.5">
                <div className="flex flex-1 items-center gap-1 rounded-xl border border-input bg-card px-2.5 py-1 text-xs text-ink shadow-2xs">
                  <Search className="size-3 text-muted-foreground" aria-hidden />
                  <span className="text-ink">水筒</span>
                  <span className="animate-pulse font-bold text-primary">|</span>
                </div>
                <div className="flex items-center rounded-xl border border-border bg-muted p-0.5">
                  <span className="flex items-center gap-0.5 rounded-lg bg-card px-2 py-0.5 text-[10px] font-bold text-primary shadow-2xs">
                    <LayoutGrid className="size-3" aria-hidden /> カード
                  </span>
                  <span className="flex items-center gap-0.5 px-2 py-0.5 text-[10px] text-muted-foreground">
                    <List className="size-3" aria-hidden /> 表
                  </span>
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl border border-primary/20 bg-card p-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                    <CheckCircle2 className="size-3" aria-hidden /> 保管中
                  </span>
                  <span className="text-[10px] text-muted-foreground">12/10 体育館</span>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-bold text-ink">サーモス 水筒（紺・0.5L）</span>
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-ink">棚: 職員室 C</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: 棚の管理 & 割り当てのミニチュアUI */}
          {step === 2 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              <div className="space-y-1 rounded-xl border border-border bg-card p-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-muted-foreground">保管棚の指定・変更</span>
                  <span className="font-bold text-primary">移動履歴を自動記録</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-bold text-primary">
                  <span>📍 職員室 棚A（貴重品・金庫）</span>
                  <span className="ml-auto text-[10px] text-muted-foreground">▼</span>
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl border border-border bg-card p-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1 font-bold text-ink">
                    <FolderPlus className="size-3 text-primary" aria-hidden />
                    <span>学校独自の棚・場所管理</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">追加・削除可能</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-ink">保健室前 BOX</span>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-ink">体育教官室</span>
                  <span className="rounded-md border border-dashed border-primary px-2 py-0.5 text-[10px] font-bold text-primary">
                    ＋ 新規追加
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: 返却記録 & 印刷・CSVのミニチュアUI */}
          {step === 3 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              <div className="space-y-1.5 rounded-xl border border-primary/20 bg-card p-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1 font-bold text-ink">
                    <UserCheck className="size-3 text-primary" aria-hidden />
                    <span>返却先の記録</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">受取人を自動記録</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 rounded-lg border border-border bg-muted/50 px-2 py-1 text-xs font-bold text-ink">
                    2年B組 佐藤 健太
                  </div>
                  <div className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground shadow-xs">
                    返却を完了
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-card p-2 text-[10px] shadow-2xs">
                <span className="font-bold text-muted-foreground">📅 3月31日 保管期限の点検用</span>
                <div className="flex items-center gap-1.5">
                  <span className="flex items-center gap-0.5 rounded-md border border-border bg-muted px-2 py-0.5 font-bold text-ink">
                    <Printer className="size-2.5" aria-hidden /> 印刷
                  </span>
                  <span className="flex items-center gap-0.5 rounded-md border border-border bg-muted px-2 py-0.5 font-bold text-ink">
                    <Download className="size-2.5" aria-hidden /> CSV
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
            <p className="text-xs font-bold text-primary">💡 ここがポイント</p>
            <p className="mt-1 text-xs text-ink/80">{current.highlight}</p>
          </div>

          <div className="flex justify-center gap-1.5 pt-2">
            {STAFF_STEPS.map((st, i) => (
              <button
                key={st.title}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`ステップ ${i + 1}: ${st.title}`}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === step ? "w-6 bg-primary" : "w-2 bg-border hover:bg-primary/40",
                )}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="text-xs font-bold text-muted-foreground hover:text-ink"
            >
              スキップ
            </button>
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button variant="outline" size="sm" onClick={handlePrev} className="rounded-full text-xs">
                  もどる
                </Button>
              )}
              <Button size="sm" onClick={handleNext} className="rounded-full text-xs font-bold shadow-soft">
                {isLast ? "台帳を使ってみる" : "つぎへ"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// 初期デフォルト場所（特別教室）※ DEFAULT_SHELVES より先に定義する
const DEFAULT_SPECIAL_PLACES = [
  "体育館",
  "グラウンド",
  "武道場",
  "図書室",
  "音楽室",
  "美術室",
  "理科室",
  "家庭科室",
  "パソコン室",
  "食堂・購買",
  "昇降口・下駄箱",
  "生徒会室",
  "部室棟",
];

// 初期デフォルト保管棚（職員室前ショーケース、職員室内、各教室、特別教室）
const DEFAULT_SHELVES = [
  "職員室前ショーケース",
  "職員室内",
  ...CLASSROOMS,
  ...DEFAULT_SPECIAL_PLACES,
];

// localStorage用のキー
const STORAGE_SHELVES_KEY = "okaeri_custom_shelves";
const STORAGE_PLACES_KEY = "okaeri_custom_places";

// 保管棚フック（すべての棚を自由に追加・削除可能）
function useCustomShelves() {
  const [shelves, setShelves] = useState<string[]>(DEFAULT_SHELVES);

  // 画面表示後に保存データを読み込む
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_SHELVES_KEY) ?? "null");
      if (Array.isArray(saved)) setShelves(saved);
    } catch {
      // 壊れたデータは無視して初期値を使う
    }
  }, []);

  const save = (next: string[]) => {
    setShelves(next);
    localStorage.setItem(STORAGE_SHELVES_KEY, JSON.stringify(next));
  };

  const addShelf = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    if (shelves.includes(trimmed)) {
      toast.error("その棚名は既に登録されています");
      return false;
    }
    save([...shelves, trimmed]);
    toast.success(`「${trimmed}」を追加しました`);
    return true;
  };

  const removeShelf = (name: string) => {
    save(shelves.filter((s) => s !== name));
    toast.success(`「${name}」を削除しました`);
  };

  // 初期リストに戻すリセット機能
  const resetShelves = () => {
    save(DEFAULT_SHELVES);
    toast.success("保管棚を初期リストにリセットしました");
  };

  return { shelves, addShelf, removeShelf, resetShelves };
}

// 拾得場所フック
function useCustomPlaces() {
  const [places, setPlaces] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PLACES_KEY) ?? "null");
      if (Array.isArray(saved)) setPlaces(saved);
    } catch {
      // 壊れたデータは無視する
    }
  }, []);

  const save = (next: string[]) => {
    setPlaces(next);
    localStorage.setItem(STORAGE_PLACES_KEY, JSON.stringify(next));
  };

  const addPlace = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    if (DEFAULT_SPECIAL_PLACES.includes(trimmed) || places.includes(trimmed)) {
      toast.error("その場所は既に登録されています");
      return false;
    }
    save([...places, trimmed]);
    toast.success(`「${trimmed}」を追加しました`);
    return true;
  };

  const removePlace = (name: string) => {
    save(places.filter((p) => p !== name));
    toast.success(`「${name}」を削除しました`);
  };

  return { places, addPlace, removePlace };
}

// 棚・場所の追加・削除ダイアログ
function ManageShelvesDialog({
  open,
  onClose,
  items,
  shelfStore,
}: {
  open: boolean;
  onClose: () => void;
  items: Item[];
  shelfStore: ReturnType<typeof useCustomShelves>;
}) {
  const { ts, setShelf } = useApp();
  const [tab, setTab] = useState<"shelves" | "places">("shelves");
  const { shelves: customShelves, addShelf, removeShelf, resetShelves } = shelfStore;
  const { places: customPlaces, addPlace, removePlace } = useCustomPlaces();
  const [inputName, setInputName] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputName.trim()) return;
    if (tab === "shelves") {
      if (addShelf(inputName)) setInputName("");
    } else {
      if (addPlace(inputName)) setInputName("");
    }
  };

  const handleRemoveShelf = (shelfName: string) => {
    const stored = items.filter((it) => it.shelf === shelfName && it.status !== "returned");
    if (stored.length > 0) {
      if (
        !confirm(
          `この棚には現在【${stored.length}件】の落とし物が保管されています。\n削除すると落とし物の保管場所が未定になりますが、本当に削除しますか？`,
        )
      ) {
        return;
      }
    }
    stored.forEach((it) => setShelf(it.id, ""));
    removeShelf(shelfName);
  };

  const handleReset = () => {
    if (confirm("保管棚を初期リストに戻しますか？")) resetShelves();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg rounded-3xl border border-border bg-card p-6 shadow-soft">
        <DialogTitle className="flex items-center gap-2 text-base font-bold text-ink">
          <FolderPlus className="size-5 text-primary" />
          保管棚と拾得場所の管理
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          学校の設備に合わせて、保管棚や落とし物が見つかる場所を自由に追加・削除できます。
        </DialogDescription>

        <div className="mt-4 flex rounded-full border border-border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setTab("shelves")}
            className={cn(
              "flex-1 rounded-full py-1.5 text-xs font-bold transition-all",
              tab === "shelves" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-ink",
            )}
          >
            保管棚の管理
          </button>
          <button
            type="button"
            onClick={() => setTab("places")}
            className={cn(
              "flex-1 rounded-full py-1.5 text-xs font-bold transition-all",
              tab === "places" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-ink",
            )}
          >
            拾得場所の管理
          </button>
        </div>

        <form onSubmit={handleAdd} className="mt-4 flex gap-2">
          <Input
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            placeholder={
              tab === "shelves" ? "新しい棚名（例: 生徒指導室ロッカー）" : "新しい場所名（例: 弓道場、第2グラウンド）"
            }
            className="flex-1 text-xs"
          />
          <Button type="submit" size="sm" className="rounded-full text-xs font-bold">
            追加
          </Button>
        </form>

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
          {tab === "shelves" ? (
            <>
              <p className="text-xs font-bold text-muted-foreground">登録中の棚（削除可能）</p>
              {customShelves.length === 0 ? (
                <p className="py-2 text-xs text-muted-foreground">登録されている棚はありません。</p>
              ) : (
                <ul className="space-y-1.5">
                  {customShelves.map((sh) => {
                    const count = items.filter((it) => it.shelf === sh && it.status !== "returned").length;
                    return (
                      <li
                        key={sh}
                        className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-ink">
                          {shelfLabel(sh, ts)}{" "}
                          {count > 0 && <span className="text-xs font-normal text-primary">({count}件保管中)</span>}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveShelf(sh)}
                          aria-label={`${shelfLabel(sh, ts)}を削除`}
                          className="size-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button variant="outline" size="sm" onClick={handleReset} className="rounded-full text-xs">
                初期リストに戻す
              </Button>
            </>
          ) : (
            <>
              <p className="text-xs font-bold text-muted-foreground">追加した場所（削除可能）</p>
              {customPlaces.length === 0 ? (
                <p className="py-2 text-xs text-muted-foreground">独自に追加された場所はありません。</p>
              ) : (
                <ul className="space-y-1.5">
                  {customPlaces.map((pl) => (
                    <li
                      key={pl}
                      className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-ink">{pl}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removePlace(pl)}
                        aria-label={`${pl}を削除`}
                        className="size-7 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-xs font-bold text-muted-foreground">標準の拾得場所（固定）</p>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_SPECIAL_PLACES.map((pl) => (
                  <span key={pl} className="rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                    {pl}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose} className="rounded-full text-xs">
            閉じる
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// 返却完了フォーム
function ReturnForm({ item, onDone }: { item: Item; onDone: () => void }) {
  const { markReturned, ts } = useApp();
  const [cls, setCls] = useState("");
  const [name, setName] = useState("");

  const give = (p: Person) => {
    markReturned(item.id, p);
    toast.success(ts("staff_returnedDone"));
    onDone();
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-primary bg-card p-3">
      <p className="text-sm font-bold text-ink">
        <Tx k="staff_pickReceiver" />
      </p>
      {(item.claimants ?? []).length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground">
            <Tx k="staff_claimants" />
          </p>
          <div className="flex flex-wrap gap-2">
            {item.claimants!.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => give(c)}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground"
              >
                <UserCheck className="size-4" aria-hidden /> {c.cls} {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          give({ id: `manual-${Date.now()}`, cls: cls.trim(), name: name.trim(), role: "student" });
        }}
        className="space-y-2 pt-2"
      >
        <p className="text-xs font-bold text-muted-foreground">または直接入力して完了:</p>
        <div className="flex gap-2">
          <Input
            value={cls}
            onChange={(e) => setCls(e.target.value)}
            placeholder="クラス（例: 2-3）"
            className="w-1/3 text-xs"
          />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="受取人の氏名"
            className="flex-1 text-xs"
            required
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={onDone} className="text-xs">
            キャンセル
          </Button>
          <Button type="submit" size="sm" className="rounded-full text-xs font-bold">
            <CheckCircle2 className="mr-1 size-3.5" /> 返却完了にする
          </Button>
        </div>
      </form>
    </div>
  );
}

function StaffPage() {
  const { isTeacher, items, setShelf, ts, locPlain } = useApp();
  const shelfStore = useCustomShelves();
  const { shelves } = shelfStore;
  const [shelfFilter, setShelfFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "returned">("all");
  const [returningId, setReturningId] = useState<string | null>(null);
  const [changingShelfId, setChangingShelfId] = useState<string | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // 生徒が「見つけた場所の教卓」で保管している場合はその教室名を返す
  function getItemEffectiveShelf(item: Item): string {
    if (item.shelf) return item.shelf;
    if (item.storedAt === "spot") return locPlain(item.place);
    return "";
  }

  // 棚の選択肢（一覧にない教室名も表示できるようにする）
  const shelfOptions = (item: Item) =>
    Array.from(new Set([...shelves, getItemEffectiveShelf(item)])).filter(Boolean);

  // 初回のみ自動で使い方ガイドを表示（未読時）
  useEffect(() => {
    const seen = localStorage.getItem("okaeri_staff_guide_seen");
    if (!seen && isTeacher) {
      setGuideOpen(true);
      localStorage.setItem("okaeri_staff_guide_seen", "true");
    }
  }, [isTeacher]);

  // 絞り込みボタンには、落とし物がある棚だけを表示
  const shelfChips = shelves.filter(
    (sh) => sh === shelfFilter || items.some((it) => getItemEffectiveShelf(it) === sh),
  );

  if (!isTeacher) {
    return (
      <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
        <Lock className="mx-auto size-12 text-muted-foreground" aria-hidden />
        <h2 className="mt-3 text-lg font-bold text-ink">先生専用の画面です</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          このページは先生アカウントでログインすると確認できます。
        </p>
        <Link
          to="/settings"
          className="mt-4 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-soft"
        >
          <KeyRound className="size-4" aria-hidden /> 設定から先生としてログイン
        </Link>
      </div>
    );
  }

  // 検索・絞り込みロジック
  const filtered = items.filter((it) => {
    const effShelf = getItemEffectiveShelf(it);

    // 保管棚フィルター
    if (shelfFilter !== "all") {
      if (shelfFilter === "unset") {
        if (effShelf) return false;
      } else {
        if (effShelf !== shelfFilter) return false;
      }
    }

    // 状態フィルター（すべて / 保管中・未返却 / 返却済み）
    if (statusFilter === "active" && it.status === "returned") return false;
    if (statusFilter === "returned" && it.status !== "returned") return false;

    // フリーワード検索（品名、特徴、場所、生徒名、棚名、カテゴリなど）
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const titleMatch = locPlain(it.title).toLowerCase().includes(q);
      const noteMatch = locPlain(it.note).toLowerCase().includes(q);
      const placeMatch = locPlain(it.place).toLowerCase().includes(q);
      const shelfMatch = (effShelf ? shelfLabel(effShelf, ts) : "").toLowerCase().includes(q);
      const finderMatch = `${it.finder?.cls ?? ""} ${it.finder?.name ?? ""}`.toLowerCase().includes(q);
      const receiverMatch = `${it.returnedTo?.cls ?? ""} ${it.returnedTo?.name ?? ""}`.toLowerCase().includes(q);
      const categoryMatch = `${it.category} ${ts(`cat_${it.category}`)}`.toLowerCase().includes(q);

      if (
        !titleMatch &&
        !noteMatch &&
        !placeMatch &&
        !shelfMatch &&
        !finderMatch &&
        !receiverMatch &&
        !categoryMatch
      ) {
        return false;
      }
    }

    return true;
  });

  const handleExportCSV = () => {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const headers = ["品名", "カテゴリ", "状態", "発見日", "発見場所", "保管場所", "拾得者", "返却先"];
    const rows = filtered.map((it) => {
      const effShelf = getItemEffectiveShelf(it);
      return [
        cell(locPlain(it.title)),
        cell(ts(`cat_${it.category}`)),
        cell(it.status === "returned" ? "返却済み" : it.status),
        cell(String(it.date)),
        cell(locPlain(it.place)),
        cell(effShelf ? shelfLabel(effShelf, ts) : "未定"),
        cell(who(it.finder) ?? ""),
        cell(who(it.returnedTo) ?? ""),
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `落とし物台帳_${new Date().toLocaleDateString("sv-SE")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSVファイルをダウンロードしました");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* ガイドモーダル */}
      <StaffWalkthroughDialog open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* 棚・場所管理モーダル */}
      <ManageShelvesDialog
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        items={items}
        shelfStore={shelfStore}
      />

      {/* ヘッダー・アクション */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle k="staff_title" desc="staff_desc" icon={ClipboardList} />

        <div className="flex flex-wrap items-center gap-2">
          {/* 使い方ガイドボタン */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setGuideOpen(true)}
            className="rounded-full border-primary/40 text-xs font-bold text-primary hover:bg-primary/10"
          >
            <BookOpen className="mr-1 size-3.5" />
            📖 使い方ガイド
          </Button>

          {/* 棚・場所管理ボタン */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setManageOpen(true)}
            className="rounded-full text-xs font-bold"
          >
            <FolderPlus className="mr-1 size-3.5" />
            ⚙️ 棚・場所の管理
          </Button>

          {/* 表示切替 */}
          <div className="flex rounded-full border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition-all",
                viewMode === "card" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" />
              カード
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition-all",
                viewMode === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <List className="size-3.5" />
              一覧表
            </button>
          </div>

          {/* 印刷・CSV */}
          <Button variant="ghost" size="sm" onClick={handlePrint} className="h-8 text-xs font-bold">
            <Printer className="mr-1 size-3.5" />
            印刷
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportCSV} className="h-8 text-xs font-bold">
            <Download className="mr-1 size-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* 検索・絞り込みバー */}
      <div className="space-y-2.5 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* フリーワード検索窓 */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="品名、特徴、場所、生徒名、棚名などで検索..."
              className="h-9 w-full rounded-full pl-9 pr-8 text-xs sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
                aria-label="検索ワードをクリア"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* 状態フィルター（すべて / 保管中 / 返却済み） */}
          <div className="flex shrink-0 self-start rounded-full border border-border bg-muted/40 p-0.5 sm:self-auto">
            {(
              [
                { id: "all", label: "すべて" },
                { id: "active", label: "保管中" },
                { id: "returned", label: "返却済み" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold transition-all",
                  statusFilter === st.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-ink",
                )}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* 棚フィルター */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2 text-xs">
          <span className="px-1 font-bold text-muted-foreground">棚:</span>
          <button
            type="button"
            onClick={() => setShelfFilter("all")}
            className={cn(
              "rounded-full px-3 py-1 font-bold transition-all",
              shelfFilter === "all" ? "bg-primary text-primary-foreground" : "text-ink hover:bg-muted",
            )}
          >
            すべて ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setShelfFilter("unset")}
            className={cn(
              "rounded-full px-3 py-1 font-bold transition-all",
              shelfFilter === "unset" ? "bg-primary text-primary-foreground" : "text-ink hover:bg-muted",
            )}
          >
            棚未定 ({items.filter((it) => !getItemEffectiveShelf(it)).length})
          </button>
          {shelfChips.map((sh) => {
            const count = items.filter((it) => getItemEffectiveShelf(it) === sh).length;
            return (
              <button
                key={sh}
                type="button"
                onClick={() => setShelfFilter(sh)}
                className={cn(
                  "rounded-full px-3 py-1 font-bold transition-all",
                  shelfFilter === sh ? "bg-primary text-primary-foreground" : "text-ink hover:bg-muted",
                )}
              >
                {shelfLabel(sh, ts)} ({count})
              </button>
            );
          })}
        </div>

        {/* 件数表示 & 条件リセット */}
        {(searchQuery || shelfFilter !== "all" || statusFilter !== "all") && (
          <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
            <span>
              該当 <strong className="font-bold text-primary">{filtered.length}</strong> 件 / 全 {items.length} 件
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setShelfFilter("all");
                setStatusFilter("all");
              }}
              className="font-bold text-primary hover:underline"
            >
              絞り込みをリセット
            </button>
          </div>
        )}
      </div>

      {/* メイン一覧：カード表示 */}
      {viewMode === "card" ? (
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
              <p className="text-sm font-bold text-muted-foreground">該当する落とし物はありません</p>
              {(searchQuery || shelfFilter !== "all" || statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setShelfFilter("all");
                    setStatusFilter("all");
                  }}
                  className="mt-3 inline-flex items-center gap-1 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
                >
                  検索・絞り込み条件をクリア
                </button>
              )}
            </div>
          ) : (
            filtered.map((item) => {
              const CatIcon = CATEGORY_ICON[item.category];
              const isReturned = item.status === "returned";
              const isChanging = changingShelfId === item.id;
              const isReturning = returningId === item.id;
              const noteText = locPlain(item.note);
              const currentShelf = getItemEffectiveShelf(item);

              return (
                <article
                  key={item.id}
                  className={cn(
                    "rounded-2xl border border-border bg-card p-4 shadow-soft transition-all",
                    isReturned && "bg-muted/30 opacity-60",
                  )}
                >
                  <div className="flex gap-4">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <ItemImage item={item} />
                      {item.valuable && (
                        <span className="absolute bottom-1 right-1 rounded-full bg-card/90 p-1 text-ink shadow-xs">
                          <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                             <ItemImage item={item} className="size-full" />
                             {item.valuable && (
                              <span className="absolute bottom-1 right-1 rounded-full bg-card/90 p-1 text-ink shadow-xs">
                                <Shield className="size-3.5" />
                                </span>
                              )}
                              </div>
<Shield className="size-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <CatIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                            <Link
                              to="/items/$id"
                              params={{ id: item.id }}
                              className="truncate font-bold text-ink hover:text-primary"
                            >
                              <Loc v={item.title} />
                            </Link>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {item.date} ・ <Loc v={item.place} />
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      {noteText && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                          <Loc v={item.note} />
                        </p>
                      )}

                      {/* 届出者・受取者 */}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {item.finder && (
                          <span className="inline-flex items-center gap-1">
                            <UserRound className="size-3" /> 届出: {who(item.finder)}
                          </span>
                        )}
                        {item.returnedTo && (
                          <span className="inline-flex items-center gap-1 font-bold text-primary">
                            <CheckCircle2 className="size-3" /> 返却済: {who(item.returnedTo)}
                          </span>
                        )}
                      </div>

                      {/* 保管場所の管理 */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground">保管棚:</span>
                          <span className={cn("text-xs font-bold", currentShelf ? "text-ink" : "text-destructive")}>
                            {currentShelf ? (
                              <>
                                {shelfLabel(currentShelf, ts)}
                                {!item.shelf && item.storedAt === "spot" && (
                                  <span className="ml-1.5 rounded-full bg-accent-soft px-2 py-0.5 text-[0.7rem] font-bold text-accent-foreground">
                                    教室保管中
                                  </span>
                                )}
                              </>
                            ) : (
                              "未定（棚を指定してください）"
                            )}
                          </span>
                          {!isReturned && (
                            <button
                              type="button"
                              onClick={() => setChangingShelfId(isChanging ? null : item.id)}
                              className="rounded-lg border border-border px-2 py-0.5 text-xs font-bold text-ink hover:bg-muted"
                            >
                              {isChanging ? "閉じる" : "変更"}
                            </button>
                          )}
                        </div>
                        {!isReturned && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReturningId(isReturning ? null : item.id)}
                            className="h-7 rounded-full text-xs font-bold"
                          >
                            返却記録
                          </Button>
                        )}
                      </div>

                      {/* 保管棚変更ドロップダウン */}
                      {isChanging && (
                        <div className="mt-2 flex items-center gap-2 rounded-xl bg-muted/40 p-2">
                          <select
                            value={currentShelf}
                            onChange={(e) => {
                              setShelf(item.id, e.target.value);
                              setChangingShelfId(null);
                              toast.success("保管棚を更新しました");
                            }}
                            className="flex-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold"
                          >
                            <option value="">未指定</option>
                            {shelfOptions(item).map((sh) => (
                              <option key={sh} value={sh}>
                                {shelfLabel(sh, ts)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* 返却フォーム */}
                      {isReturning && <ReturnForm item={item} onDone={() => setReturningId(null)} />}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        /* メイン一覧：一覧表（テーブル）表示 */
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-muted-foreground">
              <tr>
                <th className="p-3 font-bold">品名 / 特徴</th>
                <th className="p-3 font-bold">状態</th>
                <th className="p-3 font-bold">発見日 / 場所</th>
                <th className="p-3 font-bold">保管棚</th>
                <th className="p-3 font-bold">届出者</th>
                <th className="p-3 font-bold">受取人</th>
                <th className="p-3 text-right font-bold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((item: Item) => {
                const CatIcon = CATEGORY_ICON[item.category];
                const noteText = locPlain(item.note);

                return (
                  <Fragment key={item.id}>
                    <tr className={cn("transition-colors hover:bg-muted/20", item.status === "returned" && "opacity-60")}>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <CatIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <div>
                            <Link
                              to="/items/$id"
                              params={{ id: item.id }}
                              className="font-bold text-ink hover:text-primary"
                            >
                              <Loc v={item.title} />
                            </Link>
                            {noteText && (
                              <p className="max-w-xs truncate text-muted-foreground">
                                <Loc v={item.note} />
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="whitespace-nowrap p-3">
                        <p className="font-bold text-ink">{item.date}</p>
                        <p className="text-muted-foreground">
                          <Loc v={item.place} />
                        </p>
                        {item.storedAt && (
                          <p className="text-[0.7rem] font-bold text-found-strong">
                            届出先: <Tx k={`store_${item.storedAt}` as any} />
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap p-3">
                        <select
                          disabled={item.status === "returned"}
                          value={getItemEffectiveShelf(item)}
                          onChange={(e) => {
                            setShelf(item.id, e.target.value);
                            toast.success("保管棚を更新しました");
                          }}
                          className="rounded border border-border bg-card px-2 py-1 text-xs font-bold"
                        >
                          <option value="">未指定</option>
                          {shelfOptions(item).map((sh) => (
                            <option key={sh} value={sh}>
                              {shelfLabel(sh, ts)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap p-3 text-muted-foreground">{who(item.finder) ?? "—"}</td>
                      <td className="whitespace-nowrap p-3">
                        {item.returnedTo ? (
                          <span className="font-bold text-primary">{who(item.returnedTo)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap p-3 text-right">
                        {item.status !== "returned" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReturningId(returningId === item.id ? null : item.id)}
                            className="h-7 rounded-full text-xs font-bold"
                          >
                            返却記録
                          </Button>
                        )}
                      </td>
                    </tr>
                    {returningId === item.id && (
                      <tr>
                        <td colSpan={7} className="bg-muted/10 p-3">
                          <ReturnForm item={item} onDone={() => setReturningId(null)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}