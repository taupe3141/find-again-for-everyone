import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronDown, ClipboardList, Download, KeyRound, LayoutGrid, Lock, Plus, Printer, Settings, Table as TableIcon, Trash2, UserCheck, UserRound, X } from "lucide-react";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { CATEGORY_ICON, ItemImage, PageTitle, StatusBadge } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS, SPECIAL_PLACES, isSpecialPlace, shelfLabel } from "@/lib/classrooms";
import type { Item, Person } from "@/lib/types";
import type { TKey } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "落とし物台帳（先生用） — OKAERI" },
      { name: "description", content: "落とし物の保管棚管理と返却処理を行う先生専用台帳" },
      { property: "og:title", content: "落とし物台帳（先生用） — OKAERI" },
      { property: "og:description", content: "落とし物の保管棚管理と返却処理を行う先生専用台帳" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

const who = (p?: { cls: string; name: string }) => (p ? `${p.cls} ${p.name}` : null);

// 標準の棚リスト
const DEFAULT_SHELVES = ["職員室 棚A", "職員室 棚B", "職員室 棚C", "職員室 金庫", "保健室前BOX", ...CLASSROOMS];
const SHELVES_KEY = "okaeri_custom_shelves";
const PLACES_KEY = "okaeri_custom_places";

// 先生が追加・削除した棚を保存・管理する仕組み
function useCustomShelves() {
  const [custom, setCustom] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(SHELVES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allShelves = [...DEFAULT_SHELVES, ...custom];

  const addShelf = (name: string) => {
    setCustom((prev) => {
      if (prev.includes(name) || DEFAULT_SHELVES.includes(name)) return prev;
      const next = [...prev, name];
      try { localStorage.setItem(SHELVES_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const removeShelf = (name: string) => {
    setCustom((prev) => {
      const next = prev.filter((s) => s !== name);
      try { localStorage.setItem(SHELVES_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  return { allShelves, customShelves: custom, addShelf, removeShelf };
}

// 先生が追加・削除した特別教室・場所を保存・管理する仕組み
function useCustomPlaces() {
  const [custom, setCustom] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(PLACES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allSpecialPlaces = [...SPECIAL_PLACES, ...custom];

  const addSpecialPlace = (name: string) => {
    setCustom((prev) => {
      if (prev.includes(name) || (SPECIAL_PLACES as readonly string[]).includes(name)) return prev;
      const next = [...prev, name];
      try { localStorage.setItem(PLACES_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const removeSpecialPlace = (name: string) => {
    setCustom((prev) => {
      const next = prev.filter((p) => p !== name);
      try { localStorage.setItem(PLACES_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  return { allSpecialPlaces, customPlaces: custom, addSpecialPlace, removeSpecialPlace };
}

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
      <p className="text-sm font-bold text-ink"><Tx k="staff_pickReceiver" /></p>
      {(item.claimants ?? []).length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground"><Tx k="staff_claimants" /></p>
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
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!cls.trim() || !name.trim()) return;
          give({ id: `student:${cls.trim()}:${name.trim()}`, cls: cls.trim(), name: name.trim(), role: "student" });
        }}
      >
        <p className="w-full text-xs text-muted-foreground"><Tx k="staff_manual" /></p>
        <select
          aria-label={ts("login_class")}
          value={cls}
          onChange={(e) => setCls(e.target.value)}
          className="rounded-xl border border-input bg-card px-3 py-2 text-sm text-ink"
        >
          <option value="">{ts("login_class")}</option>
          {CLASSROOMS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          aria-label={ts("login_name")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={ts("login_namePh")}
          maxLength={20}
          className="min-w-32 flex-1 rounded-xl border border-input bg-card px-3 py-2 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={!cls.trim() || !name.trim()}
          className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40"
        >
          <Tx k="staff_confirm" />
        </button>
      </form>
    </div>
  );
}

function StaffRow({ item, allShelves }: { item: Item; allShelves: string[] }) {
  const { fmtDate, setShelf, ts } = useApp();
  const [open, setOpen] = useState(false);
  const Icon = CATEGORY_ICON[item.category];
  const returned = item.status === "returned";

  return (
    <div className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Icon className="size-6 text-ink" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <Link to="/items/$id" params={{ id: item.id }} className="text-lg font-bold text-ink hover:underline">
            <Loc v={item.title} />
          </Link>
          <div className="mt-0.5"><StatusBadge status={item.status} /></div>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-lg bg-muted p-2">
          <dt className="text-xs font-bold text-muted-foreground"><Tx k="staff_colDate" /></dt>
          <dd className="font-bold text-ink">{fmtDate(item.date, { year: "numeric", month: "short", day: "numeric" })}</dd>
        </div>
        <div className="rounded-lg bg-muted p-2">
          <dt className="text-xs font-bold text-muted-foreground"><Tx k="staff_colPlace" /></dt>
          <dd className="font-bold text-ink"><Loc v={item.place} /></dd>
        </div>
        <div className="col-span-2 rounded-lg bg-muted p-2">
          <dt className="text-xs font-bold text-muted-foreground">
            <label htmlFor={`shelf-${item.id}`}><Tx k="staff_colShelf" /></label>
          </dt>
          <dd>
            <select
              id={`shelf-${item.id}`}
              disabled={returned}
              value={item.shelf ?? ""}
              onChange={(e) => {
                setShelf(item.id, e.target.value);
                toast.success("保管場所を更新しました");
              }}
              className={cn("mt-0.5 w-full rounded-lg border bg-card px-2 py-1 font-bold text-ink", item.shelf ? "border-input" : "border-lost text-lost")}
            >
              <option value="">{ts("staff_unset")}</option>
              {allShelves.map((s) => (
                <option key={s} value={s}>{shelfLabel(s, ts)}</option>
              ))}
            </select>
          </dd>
        </div>
      </dl>
      <div className="mt-2 grid gap-1 text-sm text-ink sm:grid-cols-2">
        <p className="flex items-center gap-1.5">
          <UserRound className="size-4 text-muted-foreground" aria-hidden />
          <span className="font-bold"><Tx k="staff_finder" />:</span> {who(item.finder) ?? ts("staff_unknown")}
        </p>
        {returned && (
          <p className="flex items-center gap-1.5">
            <UserCheck className="size-4 text-muted-foreground" aria-hidden />
            <span className="font-bold"><Tx k="staff_receiver" />:</span> {who(item.returnedTo) ?? ts("staff_unknown")}
            {item.returnedOn && ` · ${fmtDate(item.returnedOn)}`}
          </p>
        )}
        {item.quiz && (
          <p className="flex items-start gap-1.5 sm:col-span-2">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>
              <span className="font-bold">Q.</span> {item.quiz} <span className="font-bold">→ A.</span>{" "}
              <span className="rounded bg-accent-soft px-1.5 font-bold">{item.quizAnswer ?? ts("quiz_noAnswer")}</span>
            </span>
          </p>
        )}
      </div>
      {!returned && (
        open ? <ReturnForm item={item} onDone={() => setOpen(false)} /> : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-found-strong px-4 py-2 text-sm font-bold text-primary-foreground"
          >
            <CheckCircle2 className="size-4" aria-hidden /> <Tx k="staff_return" />
            {(item.claimants?.length ?? 0) > 0 && (
              <span className="rounded-full bg-card px-1.5 text-xs text-ink">{item.claimants!.length}</span>
            )}
          </button>
        )
      )}
    </div>
  );
}

function StaffCard({ item, allShelves }: { item: Item; allShelves: string[] }) {
  const { fmtDate, setShelf, ts } = useApp();
  const [returnOpen, setReturnOpen] = useState(false);
  const Icon = CATEGORY_ICON[item.category];
  const returned = item.status === "returned";

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-soft", returned && "opacity-75")}>
      <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
        <ItemImage item={item} className="aspect-[4/3] w-full rounded-xl object-cover" />
        <div className="flex flex-col justify-between min-w-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={item.status} />
                <span className="text-xs text-muted-foreground">{fmtDate(item.date)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-4 text-primary" aria-hidden />
                <span><Tx k={`cat_${item.category}` as TKey} /></span>
              </div>
            </div>
            <Link to="/items/$id" params={{ id: item.id }} className="block text-base font-bold text-ink hover:underline truncate">
              <Loc v={item.title} />
            </Link>
            <p className="text-xs text-muted-foreground line-clamp-2"><Loc v={item.note} /></p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-muted/60 p-2">
                <span className="text-muted-foreground block text-[11px]"><Tx k="staff_colPlace" /></span>
                <span className="font-bold text-ink truncate block"><Loc v={item.place} /></span>
              </div>
              <div className="rounded-lg bg-muted/60 p-2">
                <span className="text-muted-foreground block text-[11px]"><Tx k="staff_colShelf" /></span>
                <select
                  disabled={returned}
                  value={item.shelf ?? ""}
                  onChange={(e) => {
                    setShelf(item.id, e.target.value);
                    toast.success("保管場所を更新しました");
                  }}
                  className="mt-0.5 w-full rounded border border-input bg-card px-1 py-0.5 text-xs font-bold text-ink"
                >
                  <option value="">{ts("staff_unset")}</option>
                  {allShelves.map((s) => (
                    <option key={s} value={s}>{shelfLabel(s, ts)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span><Tx k="staff_finder" />: <strong className="text-ink">{who(item.finder) ?? ts("staff_unknown")}</strong></span>
              {returned && (
                <span><Tx k="staff_receiver" />: <strong className="text-ink">{who(item.returnedTo) ?? ts("staff_unknown")}</strong></span>
              )}
            </div>
          </div>
          {!returned && (
            <div className="mt-3">
              {returnOpen ? (
                <ReturnForm item={item} onDone={() => setReturnOpen(false)} />
              ) : (
                <button
                  type="button"
                  onClick={() => setReturnOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-found-strong px-4 py-1.5 text-xs font-bold text-primary-foreground"
                >
                  <CheckCircle2 className="size-4" aria-hidden /> <Tx k="staff_return" />
                  {(item.claimants?.length ?? 0) > 0 && (
                    <span className="rounded-full bg-card px-1.5 text-[10px] text-ink">{item.claimants!.length}</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ManageModal({
  onClose,
  allShelves,
  customShelves,
  addShelf,
  removeShelf,
  allSpecialPlaces,
  customPlaces,
  addSpecialPlace,
  removeSpecialPlace,
}: {
  onClose: () => void;
  allShelves: string[];
  customShelves: string[];
  addShelf: (name: string) => void;
  removeShelf: (name: string) => void;
  allSpecialPlaces: string[];
  customPlaces: string[];
  addSpecialPlace: (name: string) => void;
  removeSpecialPlace: (name: string) => void;
}) {
  const { items, ts } = useApp();
  const [tab, setTab] = useState<"shelves" | "places">("shelves");
  const [newShelf, setNewShelf] = useState("");
  const [newPlace, setNewPlace] = useState("");

  const handleAddShelf = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newShelf.trim();
    if (!val) return;
    if (allShelves.includes(val)) {
      toast.error("その棚は既に存在します");
      return;
    }
    addShelf(val);
    setNewShelf("");
    toast.success("保管棚を追加しました");
  };

  const handleRemoveShelf = (s: string) => {
    const count = items.filter((it) => it.shelf === s && it.status !== "returned").length;
    if (count > 0) {
      toast.error(`現在 ${count} 件の落とし物が保管されているため削除できません。別の棚へ移動してください。`);
      return;
    }
    if (window.confirm(`棚「${shelfLabel(s, ts)}」を削除しますか？`)) {
      removeShelf(s);
      toast.success("保管棚を削除しました");
    }
  };

  const handleAddPlace = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newPlace.trim();
    if (!val) return;
    if (allSpecialPlaces.includes(val)) {
      toast.error("その場所は既に存在します");
      return;
    }
    addSpecialPlace(val);
    setNewPlace("");
    toast.success("拾得場所を追加しました");
  };

  const handleRemovePlace = (p: string) => {
    const pLabel = isSpecialPlace(p) ? ts(p) : p;
    if (window.confirm(`場所「${pLabel}」を削除しますか？`)) {
      removeSpecialPlace(p);
      toast.success("拾得場所を削除しました");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="size-5 text-primary" aria-hidden />
            <h2 className="text-lg font-bold text-ink">棚・場所の管理（先生専用）</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted-foreground hover:bg-muted" aria-label="閉じる">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-border pb-2">
          <button
            type="button"
            onClick={() => setTab("shelves")}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", tab === "shelves" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
          >
            保管棚の管理
          </button>
          <button
            type="button"
            onClick={() => setTab("places")}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", tab === "places" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
          >
            拾得場所（特別教室）の管理
          </button>
        </div>

        {tab === "shelves" ? (
          <div className="space-y-4">
            <form onSubmit={handleAddShelf} className="flex gap-2">
              <input
                type="text"
                placeholder="例: 生徒指導室ロッカー、事務室預かり"
                value={newShelf}
                onChange={(e) => setNewShelf(e.target.value)}
                className="flex-1 rounded-xl border border-input bg-card px-3 py-2 text-sm text-ink"
              />
              <button
                type="submit"
                disabled={!newShelf.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
              >
                <Plus className="size-4" /> 追加
              </button>
            </form>
            <div className="max-h-60 overflow-y-auto divide-y divide-border rounded-xl border border-border">
              {allShelves.map((s) => {
                const count = items.filter((it) => it.shelf === s && it.status !== "returned").length;
                const isCustom = customShelves.includes(s);
                return (
                  <div key={s} className="flex items-center justify-between p-3">
                    <div>
                      <span className="font-bold text-ink">{shelfLabel(s, ts)}</span>
                      {count > 0 && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                          保管中 {count}件
                        </span>
                      )}
                      {!isCustom && (
                        <span className="ml-2 text-[11px] text-muted-foreground">（標準）</span>
                      )}
                    </div>
                    {isCustom ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveShelf(s)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title="棚を削除"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">固定</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleAddPlace} className="flex gap-2">
              <input
                type="text"
                placeholder="例: 弓道場、第2理科室、ピロティ"
                value={newPlace}
                onChange={(e) => setNewPlace(e.target.value)}
                className="flex-1 rounded-xl border border-input bg-card px-3 py-2 text-sm text-ink"
              />
              <button
                type="submit"
                disabled={!newPlace.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
              >
                <Plus className="size-4" /> 追加
              </button>
            </form>
            <div className="max-h-60 overflow-y-auto divide-y divide-border rounded-xl border border-border">
              {allSpecialPlaces.map((p) => {
                const pLabel = isSpecialPlace(p) ? ts(p) : p;
                const isCustom = customPlaces.includes(p);
                return (
                  <div key={p} className="flex items-center justify-between p-3">
                    <div>
                      <span className="font-bold text-ink">{pLabel}</span>
                      {!isCustom && (
                        <span className="ml-2 text-[11px] text-muted-foreground">（標準）</span>
                      )}
                    </div>
                    {isCustom ? (
                      <button
                        type="button"
                        onClick={() => handleRemovePlace(p)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title="場所を削除"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">固定</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StaffTable({ list, lostTab, allShelves }: { list: Item[]; lostTab: boolean; allShelves: string[] }) {
  const { fmtDate, ts } = useApp();
  const [openId, setOpenId] = useState<string | null>(null);
  const th = "px-3 py-2 text-left text-xs font-bold text-muted-foreground whitespace-nowrap";
  const td = "px-3 py-2 align-top text-sm text-ink";

  return (
    <div className="card-soft overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse">
        <thead className="bg-muted">
          <tr>
            <th className={th}><Tx k={lostTab ? "staff_colRequested" : "staff_colDate"} /></th>
            <th className={th}><Tx k="staff_colName" /></th>
            <th className={th}><Tx k="staff_colPlace" /></th>
            <th className={th}><Tx k="staff_colShelf" /></th>
            <th className={th}><Tx k={lostTab ? "staff_colRequester" : "staff_colClaim"} /></th>
            <th className={th}><Tx k="staff_colNamed" /></th>
            <th className={th}><span className="sr-only">open</span></th>
          </tr>
        </thead>
        <tbody>
          {list.map((it) => {
            const open = openId === it.id;
            const claim = it.claimants ?? [];
            return (
              <Fragment key={it.id}>
                <tr
                  tabIndex={0}
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : it.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpenId(open ? null : it.id); } }}
                  className={cn("cursor-pointer border-t border-border hover:bg-muted/60", open && "bg-muted/60")}
                >
                  <td className={cn(td, "whitespace-nowrap")}>{fmtDate(it.date, { year: "numeric", month: "short", day: "numeric" })}</td>
                  <td className={cn(td, "font-bold")}><Loc v={it.title} /><div className="mt-1"><StatusBadge status={it.status} /></div></td>
                  <td className={td}><Loc v={it.place} /></td>
                  <td className={td}>{lostTab ? "—" : (it.shelf ? shelfLabel(it.shelf, ts) : null) ?? <span className="font-bold text-lost">{ts("staff_unset")}</span>}</td>
                  <td className={td}>
                    {lostTab
                      ? (who(it.owner) ?? ts("staff_unknown"))
                      : claim.length > 0
                        ? <span className="font-bold">{claim.map((c) => `${c.cls} ${c.name}`).join("、")}</span>
                        : ts("staff_none")}
                  </td>
                  <td className={td}>{lostTab ? "—" : it.nameOnItem ? <span className="font-bold">{it.nameOnItem}</span> : ts("staff_namedNo")}</td>
                  <td className={td}><ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden /></td>
                </tr>
                {open && (
                  <tr className="border-t border-border bg-card">
                    <td colSpan={7} className="p-0">
                      <div className="grid gap-3 p-3 sm:grid-cols-[220px_minmax(0,1fr)]">
                        <ItemImage item={it} className="aspect-[4/3] rounded-xl" />
                        <div className="min-w-0">
                          <p className="text-sm text-ink"><Loc v={it.note} /></p>
                          {lostTab ? (
                            <Link to="/items/$id" params={{ id: it.id }} className="mt-3 inline-block rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
                              <Tx k="staff_openDetail" />
                            </Link>
                          ) : (
                            <StaffRow item={it} allShelves={allShelves} />
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

type Tab = "open" | "searching" | "done";

function StaffPage() {
  const { items, isTeacher, hydrated, ts, fmtDate, locPlain } = useApp();
  const [tab, setTab] = useState<Tab>("open");
  const [shelf, setShelfFilter] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [showManage, setShowManage] = useState(false);

  const { allShelves, customShelves, addShelf, removeShelf } = useCustomShelves();
  const { allSpecialPlaces, customPlaces, addSpecialPlace, removeSpecialPlace } = useCustomPlaces();

  if (!hydrated) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;
  if (!isTeacher) {
    return (
      <div className="py-16 text-center text-ink">
        <Lock className="mx-auto mb-2 size-8" aria-hidden />
        <p><Tx k="staff_teacherOnly" /></p>
      </div>
    );
  }

  const inTab = (i: Item, t: Tab) =>
    t === "done" ? i.status === "returned"
      : t === "searching" ? i.kind === "lost" && i.status !== "returned"
        : i.kind === "found" && i.status !== "returned";

  const list = items.filter((i) => inTab(i, tab)).filter((i) => tab === "searching" || !shelf || i.shelf === shelf);
  const label: Record<Tab, TKey> = { open: "staff_open", searching: "staff_searching", done: "staff_done" };

  const handleExportCSV = () => {
    const headers = ["ID", "品名", "種別", "状態", "日付", "場所", "保管場所", "関係者"];
    const rows = list.map((it) => [
      it.id,
      locPlain(it.title),
      it.kind === "lost" ? "捜索願" : "落とし物",
      it.status,
      fmtDate(it.date),
      locPlain(it.place),
      it.shelf ? shelfLabel(it.shelf, ts) : "未設定",
      who(it.returnedTo) ?? who(it.finder) ?? who(it.owner) ?? "—",
    ]);
    const csvContent = "\uFEFF" + [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `okaeri_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSVを出力しました");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle k="staff_title" desc="staff_desc" icon={ClipboardList} />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowManage(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold text-ink shadow-soft hover:bg-muted"
          >
            <Settings className="size-4 text-primary" aria-hidden /> 棚・場所の管理
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold text-ink shadow-soft hover:bg-muted"
            title="CSVダウンロード"
          >
            <Download className="size-4" aria-hidden /> CSV出力
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold text-ink shadow-soft hover:bg-muted"
            title="印刷 / PDF"
          >
            <Printer className="size-4" aria-hidden /> 印刷
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" className="inline-grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {(["open", "searching", "done"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn("rounded-xl px-3 py-2 text-sm font-bold", tab === t ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}
              >
                <Tx k={label[t]} /> ({items.filter((i) => inTab(i, t)).length})
              </button>
            ))}
          </div>

          {tab !== "searching" && (
            <select
              aria-label={ts("staff_colShelf")}
              value={shelf}
              onChange={(e) => setShelfFilter(e.target.value)}
              className="rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold text-ink"
            >
              <option value="">{ts("staff_colShelf")}: {ts("filter_all")}</option>
              {allShelves.map((s) => (
                <option key={s} value={s}>{shelfLabel(s, ts)}</option>
              ))}
            </select>
          )}

          <span className="text-sm text-muted-foreground"><Tx k="staff_count" vars={{ n: list.length }} /></span>
        </div>

        <div className="inline-flex items-center rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setView("cards")}
            className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold", view === "cards" ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}
          >
            <LayoutGrid className="size-3.5" /> カード
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold", view === "table" ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}
          >
            <TableIcon className="size-3.5" /> 一覧表
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground"><Tx k="staff_empty" /></p>
      ) : view === "cards" ? (
        <div className="grid gap-3">
          {list.map((it) => (
            <StaffCard key={it.id} item={it} allShelves={allShelves} />
          ))}
        </div>
      ) : (
        <StaffTable list={list} lostTab={tab === "searching"} allShelves={allShelves} />
      )}

      {showManage && (
        <ManageModal
          onClose={() => setShowManage(false)}
          allShelves={allShelves}
          customShelves={customShelves}
          addShelf={addShelf}
          removeShelf={removeShelf}
          allSpecialPlaces={allSpecialPlaces}
          customPlaces={customPlaces}
          addSpecialPlace={addSpecialPlace}
          removeSpecialPlace={removeSpecialPlace}
        />
      )}
    </div>
  );
}