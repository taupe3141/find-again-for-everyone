import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fill, isLang, LANG_LOCALE, LANGS, parseRuby, stripRuby, type Lang } from "./i18n";
import type { TKey } from "./i18n/extra";
import { lookup } from "./i18n/lookup";
import { ownSamples, removeLegacyNotices } from "./handwriting";
import { findMatches } from "./matching";
import { checkComment, type ModResult } from "./moderation";
import { makeSeedItems, makeSeedNotices } from "./seed";
import { SHELVES } from "./classrooms";
import { TEXT_SIZE_PX, type HandSample, type Item, type LocText, type Notice, type NoticeType, type Person, type StoredAt, type TextSize } from "./types";

export type Settings = { lang: Lang; size: TextSize; furigana: boolean; guideSeen: boolean };
const DEFAULT_SETTINGS: Settings = { lang: "ja", size: "m", furigana: false, guideSeen: false };

const K = {
  items: "okaeri.items.v2",
  notices: "okaeri.notices.v2",
  samples: "okaeri.samples.v1",
  settings: "okaeri.settings.v1",
  user: "okaeri.user.v1",
  customShelves: "okaeri.custom_shelves.v1",
  customPlaces: "okaeri.custom_places.v1",
};

function load<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("OKAERI: could not save", key, e);
  }
}

// Supabase の okaeri_items テーブルに1件保存・更新する
async function syncItemToSupabase(item: Item) {
  try {
    const client = supabase as unknown as {
      from: (table: string) => {
        upsert: (values: { id: string; data: Item; updated_at: string }) => Promise<{ error: unknown }>;
      };
    };
    const { error } = await client.from("okaeri_items").upsert({
      id: item.id,
      data: item,
      updated_at: new Date().toISOString(),
    });
    if (error) console.warn("OKAERI: Supabase sync error", error);
  } catch (e) {
    console.warn("OKAERI: Supabase connection skipped", e);
  }
}

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => crypto.randomUUID().slice(0, 8);

export type NewItem = Omit<Item, "id" | "claims" | "comments" | "date" | "status">;

type Ctx = {
  hydrated: boolean;
  items: Item[];
  notices: Notice[];
  samples: HandSample[];
  settings: Settings;
  user: Person | null;
  isTeacher: boolean;
  customShelves: string[];
  customPlaces: string[];
  allShelves: string[];
  addCustomShelf: (name: string) => boolean;
  removeCustomShelf: (name: string) => { ok: boolean; reason?: string };
  addCustomPlace: (name: string) => boolean;
  removeCustomPlace: (name: string) => boolean;
  login: (p: Omit<Person, "id">) => void;
  logout: () => void;
  setShelf: (itemId: string, shelf: string) => void;
  setStoredAt: (itemId: string, at: StoredAt) => void;
  markReturned: (itemId: string, to: Person) => void;
  setCommentHidden: (itemId: string, commentId: string, hidden: boolean) => void;
  furiganaOn: boolean;
  locale: string;
  tr: (k: TKey, vars?: Record<string, string | number>) => string;
  ts: (k: TKey, vars?: Record<string, string | number>) => string;
  locPlain: (v: LocText) => string;
  fmtDate: (d: string | Date, opts?: Intl.DateTimeFormatOptions) => string;
  updateSettings: (p: Partial<Settings>) => void;
  addItem: (n: NewItem) => string;
  addComment: (itemId: string, text: string) => ModResult;
  toggleClaim: (itemId: string) => boolean;
  markAllRead: () => void;
  markRead: (id: string) => void;
  addSample: (image: string, replaceId?: string) => void;
  removeSample: (id: string) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<Item[]>(makeSeedItems);
  const [notices, setNotices] = useState<Notice[]>(makeSeedNotices);
  const [samples, setSamples] = useState<HandSample[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [user, setUser] = useState<Person | null>(null);
  const [customShelves, setCustomShelves] = useState<string[]>([]);
  const [customPlaces, setCustomPlaces] = useState<string[]>([]);

  useEffect(() => {
    const i = load<Item[]>(K.items);
    const n = load<Notice[]>(K.notices);
    const s = load<HandSample[]>(K.samples);
    const st = load<Partial<Settings>>(K.settings);
    const cs = load<string[]>(K.customShelves);
    const cp = load<string[]>(K.customPlaces);
    if (i) setItems(i);
    if (n) setNotices(removeLegacyNotices(n));
    if (s) setSamples(s);
    if (cs) setCustomShelves(cs);
    if (cp) setCustomPlaces(cp);
    const u = load<Person>(K.user);
    if (u) setUser(u);
    if (st) {
      setSettings({ ...DEFAULT_SETTINGS, ...st, lang: isLang(st.lang) ? st.lang : "ja" });
    } else {
      const nav = navigator.language.slice(0, 2);
      const guess = LANGS.find((l) => l === nav || (l === "tl" && nav === "fi"));
      if (guess) setSettings((p) => ({ ...p, lang: guess }));
    }
    setHydrated(true);

    // Supabase から全端末共通の落とし物データを読み込む
    (async () => {
      try {
        const client = supabase as unknown as {
          from: (table: string) => {
            select: (cols: string) => {
              order: (col: string, opts: { ascending: boolean }) => Promise<{ data: Array<{ data: Item }> | null; error: unknown }>;
            };
          };
        };
        const { data, error } = await client
          .from("okaeri_items")
          .select("data")
          .order("updated_at", { ascending: false });

        if (!error && data && data.length > 0) {
          const remoteItems = data.map((row) => row.data);
          setItems(remoteItems);
        } else if (!error && data && data.length === 0) {
          // 初回起動時：Supabaseが空なら初期サンプルデータを登録する
          const seeds = makeSeedItems();
          for (const seed of seeds) {
            await syncItemToSupabase(seed);
          }
        }
      } catch (e) {
        console.warn("OKAERI: Failed to fetch items from Supabase", e);
      }
    })();
  }, []);

  useEffect(() => { if (hydrated) save(K.items, items); }, [hydrated, items]);
  useEffect(() => { if (hydrated) save(K.notices, notices); }, [hydrated, notices]);
  useEffect(() => { if (hydrated) save(K.samples, samples); }, [hydrated, samples]);
  useEffect(() => { if (hydrated) save(K.settings, settings); }, [hydrated, settings]);
  useEffect(() => { if (hydrated) save(K.customShelves, customShelves); }, [hydrated, customShelves]);
  useEffect(() => { if (hydrated) save(K.customPlaces, customPlaces); }, [hydrated, customPlaces]);
  useEffect(() => {
    if (!hydrated) return;
    if (user) save(K.user, user);
    else localStorage.removeItem(K.user);
  }, [hydrated, user]);

  const furiganaOn = settings.lang === "ja" && settings.furigana;

  useEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = `${TEXT_SIZE_PX[settings.size]}px`;
    html.lang = LANG_LOCALE[settings.lang];
    html.classList.toggle("furigana", furiganaOn);
  }, [settings.size, settings.lang, furiganaOn]);

  const pushNotice = useCallback((type: NoticeType, itemId?: string, to?: string, score?: number) => {
    setNotices((p) => [{ id: uid(), type, itemId, date: today(), read: false, to, score }, ...p]);
  }, []);

  const patch = useCallback((id: string, f: (i: Item) => Item) => {
    setItems((p) =>
      p.map((x) => {
        if (x.id !== id) return x;
        const updated = f(x);
        void syncItemToSupabase(updated);
        return updated;
      }),
    );
  }, []);

  const allShelves = useMemo(() => Array.from(new Set([...SHELVES, ...customShelves])), [customShelves]);

  const addCustomShelf = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed || allShelves.includes(trimmed)) return false;
    setCustomShelves((p) => [...p, trimmed]);
    return true;
  }, [allShelves]);

  const removeCustomShelf = useCallback((name: string) => {
    const count = items.filter((i) => i.shelf === name).length;
    if (count > 0) {
      return { ok: false, reason: `現在 ${count} 件の落とし物が保管されているため削除できません。` };
    }
    setCustomShelves((p) => p.filter((s) => s !== name));
    return { ok: true };
  }, [items]);

  const addCustomPlace = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed || customPlaces.includes(trimmed)) return false;
    setCustomPlaces((p) => [...p, trimmed]);
    return true;
  }, [customPlaces]);

  const removeCustomPlace = useCallback((name: string) => {
    setCustomPlaces((p) => p.filter((x) => x !== name));
    return true;
  }, []);

  const value = useMemo<Ctx>(() => {
    const lang = settings.lang;
    const locale = LANG_LOCALE[lang];
    const tr: Ctx["tr"] = (k, vars) => fill(lookup(lang, k), vars);
    const ts: Ctx["ts"] = (k, vars) => stripRuby(tr(k, vars));
    return {
      hydrated,
      items,
      notices: notices.filter((n) => !n.to || n.to === user?.id),
      samples,
      user,
      isTeacher: user?.role === "teacher",
      customShelves,
      customPlaces,
      allShelves,
      addCustomShelf,
      removeCustomShelf,
      addCustomPlace,
      removeCustomPlace,
      login: (p) => setUser({ ...p, id: `${p.role}:${p.cls}:${p.name}` }),
      logout: () => setUser(null),
      setShelf: (id, shelf) => patch(id, (i) => ({ ...i, shelf })),
      setStoredAt: (id, at) => patch(id, (i) => ({ ...i, storedAt: at })),
      markReturned: (id, to) => patch(id, (i) => ({ ...i, status: "returned", returnedTo: to, returnedOn: today() })),
      setCommentHidden: (id, cid, hidden) =>
        patch(id, (i) => ({ ...i, comments: i.comments.map((c) => (c.id === cid ? { ...c, hidden } : c)) })),
      settings,
      furiganaOn,
      locale,
      tr,
      ts,
      locPlain: (v) => ("raw" in v ? v.raw : ts(v.k)),
      fmtDate: (d, opts = { month: "short", day: "numeric" }) =>
        new Intl.DateTimeFormat(locale, opts).format(typeof d === "string" ? new Date(`${d}T00:00:00`) : d),
      updateSettings: (p) => setSettings((s) => ({ ...s, ...p })),
      addItem: (n) => {
        const id = uid();
        const item: Item = {
          ...n,
          id,
          date: today(),
          status: n.kind === "found" ? "storing" : "searching",
          mine: n.kind === "lost" ? true : n.mine,
          finder: n.kind === "found" ? (user ?? undefined) : undefined,
          ownerId: n.kind === "lost" ? user?.id : undefined,
          owner: n.kind === "lost" ? (user ?? undefined) : undefined,
          claims: 0,
          comments: [],
        };
        setItems((p) => [item, ...p]);
        void syncItemToSupabase(item);
        pushNotice("posted", id, user?.id);
        for (const m of findMatches(item, items)) {
          if (item.kind === "found") {
            pushNotice("match", id, m.item.ownerId, m.score);
          } else {
            pushNotice("match", m.item.id, user?.id, m.score);
            if (m.item.finder) pushNotice("matchFound", id, m.item.finder.id, m.score);
          }
        }
        return id;
      },
      addComment: (itemId, text) => {
        const now = Date.now();
        const mine = items.flatMap((i) => i.comments).filter((c) => c.author && c.author.id === user?.id && c.at);
        const res = checkComment(text, mine.map((c) => ({ text: "raw" in c.text ? c.text.raw : "", at: c.at ?? 0 })), now);
        if (res !== "ok") return res;
        patch(itemId, (it) => ({
          ...it,
          comments: [...it.comments, { id: uid(), text: { raw: text }, by: "me", date: today(), at: now, author: user ?? undefined }],
        }));
        return res;
      },
      toggleClaim: (itemId) => {
        const it = items.find((x) => x.id === itemId);
        const next = !it?.claimedByMe;
        patch(itemId, (x) => ({
          ...x,
          claimedByMe: next,
          claims: Math.max(0, x.claims + (next ? 1 : -1)),
          claimants: next && user
            ? [...(x.claimants ?? []).filter((c) => c.id !== user.id), user]
            : (x.claimants ?? []).filter((c) => c.id !== user?.id),
        }));
        if (next) pushNotice("claim", itemId);
        return next;
      },
      markAllRead: () => setNotices((p) => p.map((n) => ({ ...n, read: true }))),
      markRead: (id) => setNotices((p) => p.map((n) => (n.id === id ? { ...n, read: true } : n))),
      addSample: (image, replaceId) => {
        if (!user) return;
        setSamples((p) => {
          if (replaceId) return p.map((s) => s.id === replaceId && s.ownerId === user.id ? { ...s, image } : s);
          return [{ id: uid(), name: user.name, cls: user.cls, ownerId: user.id, image }, ...p];
        });
      },
      removeSample: (id) => {
        if (!user || !ownSamples(samples, user.id).some((s) => s.id === id)) return;
        setSamples((p) => p.filter((s) => s.id !== id));
      },
    };
  }, [hydrated, items, notices, samples, settings, user, furiganaOn, pushNotice, patch, customShelves, customPlaces, allShelves, addCustomShelf, removeCustomShelf, addCustomPlace, removeCustomPlace]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

export function Rt({ text }: { text: string }) {
  const { furiganaOn } = useApp();
  if (!furiganaOn) return <>{stripRuby(text)}</>;
  return (
    <>
      {parseRuby(text).map((p, i) =>
        p.ruby ? (
          <ruby key={i}>
            {p.base}
            <rt>{p.ruby}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{p.base}</Fragment>
        ),
      )}
    </>
  );
}

export function Tx({ k, vars }: { k: TKey; vars?: Record<string, string | number> }) {
  const { tr } = useApp();
  return <Rt text={tr(k, vars)} />;
}

export function Loc({ v }: { v: LocText }) {
  if ("raw" in v) return <>{v.raw}</>;
  return <Tx k={v.k} />;
}