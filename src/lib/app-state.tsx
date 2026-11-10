import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fill, isLang, LANG_LOCALE, LANGS, parseRuby, stripRuby, type Lang } from "./i18n";
import type { TKey } from "./i18n/extra";
import { lookup } from "./i18n/lookup";
import { makeSeedItems, makeSeedNotices } from "./seed";
import { TEXT_SIZE_PX, type HandSample, type Item, type LocText, type Notice, type NoticeType, type TextSize } from "./types";

export type Settings = { lang: Lang; size: TextSize; furigana: boolean; guideSeen: boolean };
const DEFAULT_SETTINGS: Settings = { lang: "ja", size: "m", furigana: false, guideSeen: false };

const K = {
  items: "okaeri.items.v2",
  notices: "okaeri.notices.v2",
  samples: "okaeri.samples.v1",
  settings: "okaeri.settings.v1",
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

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => crypto.randomUUID().slice(0, 8);

export type NewItem = Omit<Item, "id" | "claims" | "comments" | "date" | "status">;

type Ctx = {
  hydrated: boolean;
  items: Item[];
  notices: Notice[];
  samples: HandSample[];
  settings: Settings;
  furiganaOn: boolean;
  locale: string;
  /** String with furigana markup, variables filled. */
  tr: (k: TKey, vars?: Record<string, string | number>) => string;
  /** Plain string (no furigana) for placeholders, aria labels, toasts. */
  ts: (k: TKey, vars?: Record<string, string | number>) => string;
  locPlain: (v: LocText) => string;
  fmtDate: (d: string | Date, opts?: Intl.DateTimeFormatOptions) => string;
  updateSettings: (p: Partial<Settings>) => void;
  addItem: (n: NewItem) => string;
  addComment: (itemId: string, text: string) => void;
  toggleClaim: (itemId: string) => boolean;
  markAllRead: () => void;
  markRead: (id: string) => void;
  addSample: (name: string, image: string) => void;
  removeSample: (id: string) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<Item[]>(makeSeedItems);
  const [notices, setNotices] = useState<Notice[]>(makeSeedNotices);
  const [samples, setSamples] = useState<HandSample[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const i = load<Item[]>(K.items);
    const n = load<Notice[]>(K.notices);
    const s = load<HandSample[]>(K.samples);
    const st = load<Partial<Settings>>(K.settings);
    if (i) setItems(i);
    if (n) setNotices(n);
    if (s) setSamples(s);
    if (st) {
      setSettings({ ...DEFAULT_SETTINGS, ...st, lang: isLang(st.lang) ? st.lang : "ja" });
    } else {
      const nav = navigator.language.slice(0, 2);
      const guess = LANGS.find((l) => l === nav || (l === "tl" && nav === "fi"));
      if (guess) setSettings((p) => ({ ...p, lang: guess }));
    }
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) save(K.items, items); }, [hydrated, items]);
  useEffect(() => { if (hydrated) save(K.notices, notices); }, [hydrated, notices]);
  useEffect(() => { if (hydrated) save(K.samples, samples); }, [hydrated, samples]);
  useEffect(() => { if (hydrated) save(K.settings, settings); }, [hydrated, settings]);

  const furiganaOn = settings.lang === "ja" && settings.furigana;

  useEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = `${TEXT_SIZE_PX[settings.size]}px`;
    html.lang = LANG_LOCALE[settings.lang];
    html.classList.toggle("furigana", furiganaOn);
  }, [settings.size, settings.lang, furiganaOn]);

  const pushNotice = useCallback((type: NoticeType, itemId?: string) => {
    setNotices((p) => [{ id: uid(), type, itemId, date: today(), read: false }, ...p]);
  }, []);

  const value = useMemo<Ctx>(() => {
    const lang = settings.lang;
    const locale = LANG_LOCALE[lang];
    const tr: Ctx["tr"] = (k, vars) => fill(lookup(lang, k), vars);
    const ts: Ctx["ts"] = (k, vars) => stripRuby(tr(k, vars));
    return {
      hydrated,
      items,
      notices,
      samples,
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
          claims: 0,
          comments: [],
        };
        setItems((p) => [item, ...p]);
        pushNotice("posted", id);
        return id;
      },
      addComment: (itemId, text) =>
        setItems((p) =>
          p.map((it) =>
            it.id === itemId
              ? { ...it, comments: [...it.comments, { id: uid(), text: { raw: text }, by: "me", date: today() }] }
              : it,
          ),
        ),
      toggleClaim: (itemId) => {
        const it = items.find((x) => x.id === itemId);
        const next = !it?.claimedByMe;
        setItems((p) =>
          p.map((x) =>
            x.id === itemId ? { ...x, claimedByMe: next, claims: Math.max(0, x.claims + (next ? 1 : -1)) } : x,
          ),
        );
        if (next) pushNotice("claim", itemId);
        return next;
      },
      markAllRead: () => setNotices((p) => p.map((n) => ({ ...n, read: true }))),
      markRead: (id) => setNotices((p) => p.map((n) => (n.id === id ? { ...n, read: true } : n))),
      addSample: (name, image) => setSamples((p) => [{ id: uid(), name, image }, ...p]),
      removeSample: (id) => setSamples((p) => p.filter((s) => s.id !== id)),
    };
  }, [hydrated, items, notices, samples, settings, furiganaOn, pushNotice]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

/** Renders text with furigana markup; ruby is shown only when Japanese + furigana ON. */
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
