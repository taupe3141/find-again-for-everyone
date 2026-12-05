import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { HelpCircle, Megaphone, PackageCheck, Search, Shield, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_ICON, Chip, KaeruSays, PageTitle } from "@/components/okaeri/bits";
import { ItemGrid } from "@/components/okaeri/ItemCard";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { FILTERS, searchItems, type Filter } from "@/lib/search";
import { CATEGORIES, type Category } from "@/lib/types";
import { CLASSROOMS, SPECIAL_PLACES, isSpecialPlace } from "@/lib/classrooms";

type S = { q?: string | undefined; f?: Filter | undefined; c?: Category | undefined; p?: string | undefined };

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>): S => ({
    q: typeof s["q"] === "string" && s["q"] ? s["q"] : undefined,
    f: (FILTERS as readonly string[]).includes(String(s["f"])) && s["f"] !== "all" ? (s["f"] as Filter) : undefined,
    c: (CATEGORIES as readonly string[]).includes(String(s["c"])) ? (s["c"] as Category) : undefined,
    p: typeof s["p"] === "string" && (CLASSROOMS.includes(s["p"]) || isSpecialPlace(s["p"])) ? s["p"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "さがす — OKAERI" },
      { name: "description", content: "「イヤホン 体育館」のようにスペース区切りで落とし物をフリーワード検索。" },
      { property: "og:title", content: "さがす — OKAERI" },
      { property: "og:description", content: "落とし物と捜索願をフリーワードで検索。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

const FILTER_META: Record<Filter, { k: TKey; icon?: typeof Search }> = {
  all: { k: "filter_all" },
  found: { k: "filter_found", icon: PackageCheck },
  lost: { k: "filter_lost", icon: Megaphone },
  whose: { k: "filter_whose", icon: HelpCircle },
  valuable: { k: "filter_valuable", icon: Shield },
};

function SearchPage() {
  const { q = "", f = "all", c, p } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const { items, ts } = useApp();
  const results = useMemo(() => searchItems(items, q, f, c, p), [items, q, f, c, p]);
  const set = (p: Partial<S>) => navigate({ search: (prev) => ({ ...prev, ...p }), replace: true });
  // Keep typed text local so Japanese IME input is not interrupted; sync to the URL after typing pauses.
  const [text, setText] = useState(q);
  const composing = useRef(false);
  useEffect(() => { if (!composing.current) setText(q); }, [q]);
  useEffect(() => {
    if (composing.current || text === q) return;
    const t = setTimeout(() => set({ q: text || undefined }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div>
      <PageTitle k="search_title" icon={Search} />
      {results.length > 0 && <KaeruSays k="say_fukurou_search" who="fukurou" pose="magnifier" className="mb-4" />}
      <div className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-4 py-2 shadow-soft">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(e) => { composing.current = false; setText(e.currentTarget.value); }}
          placeholder={ts("search_ph")}
          aria-label={ts("search_title")}
          className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button type="button" onClick={() => { setText(""); set({ q: undefined }); }} aria-label="clear" className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((x) => (
          <Chip key={x} active={f === x} icon={FILTER_META[x].icon} onClick={() => set({ f: x === "all" ? undefined : x })}>
            <Tx k={FILTER_META[x].k} />
          </Chip>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((cat) => (
          <Chip key={cat} active={c === cat} icon={CATEGORY_ICON[cat]} onClick={() => set({ c: c === cat ? undefined : cat })}>
            <Tx k={`cat_${cat}` as TKey} />
          </Chip>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor="place-filter" className="shrink-0 text-sm font-bold text-ink"><Tx k="search_place" /></label>
        <select id="place-filter" value={p ?? ""} onChange={(e) => set({ p: e.target.value || undefined })} className="min-w-0 flex-1 rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold sm:flex-none">
          <option value="">{ts("search_placeAll")}</option>
          <optgroup label={ts("post_classrooms")}>
            {CLASSROOMS.map((r) => <option key={r} value={r}>{r}</option>)}
          </optgroup>
          <optgroup label={ts("post_otherPlaces")}>
            {SPECIAL_PLACES.map((r) => <option key={r} value={r}>{ts(r)}</option>)}
          </optgroup>
        </select>
      </div>

      <p className="mb-3 mt-5 text-sm font-bold text-muted-foreground" aria-live="polite">
        <Tx k="search_results" vars={{ n: results.length }} />
      </p>
      {results.length ? (
        <ItemGrid items={results} />
      ) : (
        <div className="space-y-4">
          <KaeruSays k="search_none" who="inu" pose="notebook" />
          <Link to="/post" search={{ kind: "lost" }} className="inline-flex items-center gap-2 rounded-full bg-lost px-5 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-95">
            <Megaphone className="size-4" aria-hidden /> <Tx k="lost_new" />
          </Link>
        </div>
      )}
    </div>
  );
}
