import { shelfLabel } from "@/lib/classrooms";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Archive, ArrowLeft, EyeOff, Sparkles, UserCheck, UserRound, CalendarClock, Calendar, Eye, HandHeart, KeyRound, MapPin, MessageCircle, Send, Shield, StickyNote } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ItemCard } from "@/components/okaeri/ItemCard";
import { ItemImage, StatusBadge, ValuableTag, WhoseTag } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { storageDeadline } from "@/lib/deadline";
import type { TKey } from "@/lib/i18n/extra";
import { findMatches } from "@/lib/matching";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/items/$id")({
  head: () => ({
    meta: [
      { title: "落とし物の詳細 — OKAERI" },
      { name: "description", content: "落とし物・捜索願の写真、場所、特徴とみんなのコメント。" },
      { property: "og:title", content: "落とし物の詳細 — OKAERI" },
      { property: "og:description", content: "写真、場所、特徴とみんなのコメント。" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ItemPage,
});

function Row({ icon: Icon, k, children }: { icon: typeof MapPin; k: TKey; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-2.5">
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs font-bold text-muted-foreground"><Tx k={k} /></dt>
        <dd className="text-sm text-ink">{children}</dd>
      </div>
    </div>
  );
}

function ItemPage() {
  const { id } = Route.useParams();
  const { items, hydrated, fmtDate, toggleClaim, addComment, ts, isTeacher, user, setCommentHidden, setStoredAt } = useApp();
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const item = items.find((i) => i.id === id);

  if (!item) {
    if (!hydrated) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;
    return (
      <div className="py-16 text-center">
        <p className="text-ink"><Tx k="item_notFound" /></p>
        <Link to="/" className="mt-4 inline-block font-bold text-primary underline"><Tx k="nav_home" /></Link>
      </div>
    );
  }

  const isFound = item.kind === "found";
  const matches = findMatches(item, items).slice(0, 4);
  const who = (p?: { cls: string; name: string }) => (p ? `${p.cls} ${p.name}` : ts("staff_unknown"));
  const claimLabel: TKey = item.whose ? (item.claimedByMe ? "whose_meDone" : "whose_me") : item.claimedByMe ? "item_mineDone" : "item_mine";

  return (
    <div className="mx-auto max-w-3xl">
      <button type="button" onClick={() => history.back()} className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> <Tx k="item_back" />
      </button>

      <article className="card-soft overflow-hidden">
        <div className="grid md:grid-cols-2">
          <ItemImage item={item} className="aspect-[4/3] md:aspect-auto md:min-h-80" />
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={item.status} />
              {item.whose && <WhoseTag />}
              {item.valuable && <ValuableTag />}
              {item.mine && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary"><Tx k="item_myRequest" /></span>}
            </div>
            <h1 className="mt-2 text-2xl text-ink"><Loc v={item.title} /></h1>
            <dl className="mt-2 divide-y divide-border">
              <Row icon={MapPin} k="item_place"><Loc v={item.place} /></Row>
              <Row icon={StickyNote} k="item_note"><Loc v={item.note} /></Row>
              {isFound && item.storedAt && (
                <Row icon={Archive} k="store_label">
                  {item.storedAt === "other" ? item.storedNote : <Tx k={`store_${item.storedAt}` as TKey} />}
                </Row>
              )}
              <Row icon={Calendar} k="item_date">{fmtDate(item.date, { year: "numeric", month: "short", day: "numeric" })}</Row>
              {isFound && hydrated && (
                <Row icon={CalendarClock} k="item_deadline">
                  {fmtDate(storageDeadline(new Date(`${item.date}T00:00:00`)), { year: "numeric", month: "long", day: "numeric" })}
                </Row>
              )}
            </dl>
            {isFound && item.storedAt === "self" && (item.mine || (user && item.finder?.id === user.id)) && (
              <button type="button" onClick={() => { setStoredAt(item.id, "staff"); toast.success(ts("store_toStaffDone")); }}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-found-strong px-5 py-3 font-bold text-primary-foreground hover:brightness-95">
                <Archive className="size-5" aria-hidden /> <Tx k="store_toStaff" />
              </button>
            )}
            {item.handwriting && !item.valuable && (
              <div className="mt-3 rounded-xl bg-sky-soft p-3">
                <p className="text-xs font-bold text-ink"><Tx k="item_handwriting" /></p>
                <p className="mt-1 font-hand text-2xl text-ink">{item.handwriting}</p>
                <Link to="/handwriting" className="mt-1 inline-block text-xs font-bold text-primary underline"><Tx k="hw_title" /></Link>
              </div>
            )}
          </div>
        </div>

        {item.valuable && (
          <div className="flex gap-3 border-t border-border bg-accent-soft p-4">
            <Shield className="mt-0.5 size-5 shrink-0 text-ink" aria-hidden />
            <div className="text-sm text-ink">
              <p className="font-bold"><Tx k="valuable" /></p>
              <p><Tx k="valuable_desc" /></p>
              {item.quiz && (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-card p-2">
                  <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span><span className="font-bold"><Tx k="quiz_label" />:</span> {item.quiz}<br /><span className="text-xs text-muted-foreground"><Tx k="quiz_hidden" /></span></span>
                </p>
              )}
            </div>
          </div>
        )}

        {isTeacher && (
          <div className="border-t border-border bg-sky-soft p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink"><Shield className="size-4" aria-hidden /><Tx k="staff_onlyYou" /></p>
            <dl className="grid gap-x-4 sm:grid-cols-2">
              <Row icon={UserRound} k="staff_finder">{who(item.finder)}</Row>
              <Row icon={Archive} k="staff_colShelf">{item.shelf ? shelfLabel(item.shelf, ts) : ts("staff_unset")}</Row>
              {item.valuable && <Row icon={KeyRound} k="quiz_answer">{item.quizAnswer ?? ts("quiz_noAnswer")}</Row>}
              {item.returnedTo && <Row icon={UserCheck} k="staff_receiver">{who(item.returnedTo)} · {item.returnedOn && fmtDate(item.returnedOn)}</Row>}
            </dl>
            <Link to="/staff" className="mt-1 inline-block text-xs font-bold text-primary underline"><Tx k="staff_title" /></Link>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t border-border p-4">
          {isFound ? (
            <button
              type="button"
              aria-pressed={!!item.claimedByMe}
              onClick={() => {
                if (toggleClaim(item.id)) toast.success(ts(item.whose ? "whose_meDone" : "item_mineDone"));
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 font-bold transition-colors sm:flex-none",
                item.claimedByMe ? "bg-found-soft text-found-strong" : "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              <HandHeart className="size-5" aria-hidden /> <Tx k={claimLabel} />
            </button>
          ) : (
            !item.mine && (
              <button type="button" onClick={() => input.current?.focus()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-lost px-5 py-3 font-bold text-primary-foreground hover:brightness-95 sm:flex-none">
                <Eye className="size-5" aria-hidden /> <Tx k="item_sawIt" />
              </button>
            )
          )}
          {item.claims > 0 && (
            <span className="self-center text-xs font-bold text-muted-foreground"><Tx k="whose_count" vars={{ n: item.claims }} /></span>
          )}
        </div>
      </article>

      {matches.length > 0 && (
        <section className="mt-6" aria-labelledby="match-h">
          <h2 id="match-h" className="mb-3 flex items-center gap-2 text-lg text-ink">
            <Sparkles className="size-5 text-accent" aria-hidden /> <Tx k={isFound ? "match_titleLost" : "match_title"} />
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {matches.map((m) => (
              <li key={m.item.id} className="relative">
                <ItemCard item={m.item} />
                <span className="absolute right-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-primary-foreground"><Tx k="match_score" vars={{ n: m.score }} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6" aria-labelledby="comments-h">
        <h2 id="comments-h" className="mb-3 flex items-center gap-2 text-lg text-ink">
          <MessageCircle className="size-5" aria-hidden /> <Tx k="item_comments" /> <span className="text-sm text-muted-foreground">{item.comments.length}</span>
        </h2>
        {item.comments.length === 0 ? (
          <p className="text-sm text-muted-foreground"><Tx k="item_noComments" /></p>
        ) : (
          <ul className="space-y-2">
            {item.comments.map((c) => {
              const me = c.author ? c.author.id === user?.id : c.by === "me";
              if (c.hidden && !isTeacher) {
                return <li key={c.id} className="text-xs italic text-muted-foreground"><EyeOff className="mr-1 inline size-3.5" aria-hidden /><Tx k="mod_deleted" /></li>;
              }
              return (
                <li key={c.id} className={cn("flex", me && "justify-end")}>
                  <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", c.hidden && "opacity-50", me ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card text-ink shadow-soft")}>
                    <p className="mb-0.5 text-[0.7rem] font-bold opacity-75">
                      {isTeacher && c.author ? `${c.author.cls} ${c.author.name}` : <Tx k={me ? "item_byYou" : "item_byFriend"} />} · {fmtDate(c.date)}
                    </p>
                    <p className="whitespace-pre-wrap"><Loc v={c.text} /></p>
                    {isTeacher && (
                      <button type="button" onClick={() => setCommentHidden(item.id, c.id, !c.hidden)} className="mt-1 inline-flex items-center gap-1 text-[0.7rem] font-bold underline">
                        <EyeOff className="size-3" aria-hidden /> <Tx k={c.hidden ? "mod_restore" : "mod_delete"} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t) return;
            const r = addComment(item.id, t);
            if (r === "ok") setText("");
            else toast.error(ts(r === "ng_word" ? "mod_ng" : r === "duplicate" ? "mod_dup" : "mod_fast"));
          }}
        >
          <p className="w-full text-xs text-muted-foreground"><Tx k="mod_notice" /></p>
          <textarea
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder={ts("item_commentPh")}
            aria-label={ts("item_comments")}
            className="min-h-12 flex-1 resize-none rounded-2xl border border-input bg-card px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button type="submit" disabled={!text.trim()} className="inline-flex h-12 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-40">
            <Send className="size-4" aria-hidden /> <Tx k="item_send" />
          </button>
        </form>
      </section>
    </div>
  );
}
