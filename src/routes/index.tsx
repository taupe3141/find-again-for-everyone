import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useHydrated } from "@tanstack/react-router";
import { CalendarClock, Sparkles, ChevronRight, Megaphone, PackageSearch, PenLine, Search } from "lucide-react";
import { useState } from "react";
import { ItemCard, ItemGrid } from "@/components/okaeri/ItemCard";
import { KaeruSays } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { daysUntilDeadline, storageDeadline } from "@/lib/deadline";
import type { TKey } from "@/lib/i18n/extra";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OKAERI — 学校の落とし物をみんなで探そう" },
      { name: "description", content: "落とし物の検索、「これ誰の？」掲示板、捜索願、AI筆跡照合ができる校内落とし物アプリ。" },
      { property: "og:title", content: "OKAERI — 学校の落とし物をみんなで探そう" },
      { property: "og:description", content: "落とし物の検索、「これ誰の？」掲示板、捜索願、AI筆跡照合。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const MORE = "flex items-center text-sm font-bold text-primary hover:underline";

function Section({ k, more, children }: { k: TKey; more: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg text-ink"><Tx k={k} /></h2>
        {more}
      </div>
      {children}
    </section>
  );
}

function Home() {
  const { items, ts, fmtDate, notices } = useApp();
  const newMatches = notices.filter((n) => !n.read && (n.type === "match" || n.type === "matchFound"));
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const found = items.filter((i) => i.kind === "found");
  const lost = items.filter((i) => i.kind === "lost");
  const whose = items.filter((i) => i.whose && i.status !== "returned");
  const stats: [TKey, number][] = [
    ["home_statStoring", items.filter((i) => i.status === "storing" || i.status === "pending").length],
    ["home_statReturned", items.filter((i) => i.status === "returned").length],
    ["home_statRequests", lost.filter((i) => i.status === "searching").length],
  ];

  return (
    <div>
      <KaeruSays k="kaeru_home" />

      {hydrated && newMatches.length > 0 && (
        <Link to="/notices" data-testid="home-match-alert" className="card-soft mt-4 flex items-center gap-3 border-found/50 bg-found-soft p-3 hover:brightness-[0.98]">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-found-strong text-primary-foreground"><Sparkles className="size-5" aria-hidden /></span>
          <span className="min-w-0 flex-1 text-sm font-bold text-ink"><Tx k={newMatches[0]?.type === "match" ? "notice_match" : "notice_matchFound"} /></span>
          <span className="shrink-0 rounded-full bg-lost px-2 py-0.5 text-xs font-bold text-primary-foreground">{newMatches.length}</span>
          <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden />
        </Link>
      )}

      <form
        role="search"
        className="mt-5 flex items-center gap-2 rounded-full border-2 border-ink bg-card py-1.5 pl-4 pr-1.5 shadow-soft"
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ to: "/search", search: { q: q.trim() || undefined } });
        }}
      >
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={ts("search_ph")}
          aria-label={ts("search_title")}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-muted-foreground"
        />
        <button type="submit" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
          <Tx k="nav_search" />
        </button>
      </form>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link to="/post" search={{ kind: "lost" }} className="card-soft flex items-center gap-3 border-lost/50 bg-lost-soft p-4 hover:brightness-[0.98]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lost text-primary-foreground"><Megaphone className="size-5" aria-hidden /></span>
          <span>
            <span className="block font-display text-lg font-bold text-lost-strong"><Tx k="home_lostBtn" /></span>
            <span className="block text-xs text-ink"><Tx k="home_lostDesc" /></span>
          </span>
        </Link>
        <Link to="/post" search={{ kind: "found" }} className="card-soft flex items-center gap-3 border-found/50 bg-found-soft p-4 hover:brightness-[0.98]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-found-strong text-primary-foreground"><PackageSearch className="size-5" aria-hidden /></span>
          <span>
            <span className="block font-display text-lg font-bold text-found-strong"><Tx k="home_foundBtn" /></span>
            <span className="block text-xs text-ink"><Tx k="home_foundDesc" /></span>
          </span>
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
        <div className="card-soft flex items-center gap-4 p-4">
          <CalendarClock className="size-9 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink"><Tx k="home_deadlineT" /></p>
            <p className="text-xs text-muted-foreground">
              <Tx k="home_deadlineB" vars={{ date: hydrated ? fmtDate(storageDeadline(new Date()), { year: "numeric", month: "long", day: "numeric" }) : "3/31" }} />
            </p>
          </div>
          <p className="shrink-0 rounded-xl bg-accent-soft px-3 py-2 text-center font-display text-sm font-bold text-ink">
            {hydrated ? <Tx k="home_daysLeft" vars={{ days: daysUntilDeadline(new Date()) }} /> : "—"}
          </p>
        </div>
        <ul className="grid grid-cols-3 gap-2">
          {stats.map(([k, n]) => (
            <li key={k} className="card-soft flex flex-col items-center justify-center p-2 text-center">
              <span className="font-display text-2xl font-bold text-ink">{n}</span>
              <span className="text-[0.7rem] leading-tight text-muted-foreground"><Tx k={k} /></span>
            </li>
          ))}
        </ul>
      </div>

      <Section k="home_whose" more={<Link to="/whose" className={MORE}><Tx k="home_seeAll" /> <ChevronRight className="size-4" aria-hidden /></Link>}>
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {whose.map((it) => (
            <li key={it.id} className="flex w-44 shrink-0 snap-start sm:w-52"><ItemCard item={it} /></li>
          ))}
        </ul>
      </Section>

      <Section k="home_recent" more={<Link to="/search" search={{ f: "found" }} className={MORE}><Tx k="home_seeAll" /> <ChevronRight className="size-4" aria-hidden /></Link>}>
        <ItemGrid items={found.slice(0, 4)} />
      </Section>

      <Section k="home_requests" more={<Link to="/search" search={{ f: "lost" }} className={MORE}><Tx k="home_seeAll" /> <ChevronRight className="size-4" aria-hidden /></Link>}>
        <ul className="space-y-2">
          {lost.slice(0, 3).map((it) => (
            <li key={it.id}>
              <Link to="/items/$id" params={{ id: it.id }} className="card-soft flex items-center gap-3 p-3 hover:bg-muted/40">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lost-soft text-lost-strong"><Megaphone className="size-4" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink"><Loc v={it.title} /></span>
                  <span className="block truncate text-xs text-muted-foreground"><Loc v={it.place} /> · {fmtDate(it.date)}</span>
                </span>
                {it.mine && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary"><Tx k="item_byYou" /></span>}
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Link to="/handwriting" className="mt-8 flex items-center gap-4 rounded-2xl bg-ink p-5 text-primary-foreground hover:brightness-110">
        <PenLine className="size-8 shrink-0 text-sky" aria-hidden />
        <span className="flex-1">
          <span className="block font-display text-lg font-bold"><Tx k="hw_title" /></span>
          <span className="block text-sm opacity-80"><Tx k="kaeru_hw" /></span>
        </span>
        <ChevronRight className="size-5" aria-hidden />
      </Link>
    </div>
  );
}
