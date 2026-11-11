import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarClock, Calendar, Eye, HandHeart, KeyRound, MapPin, MessageCircle, Send, Shield, StickyNote } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ItemImage, StatusBadge, ValuableTag, WhoseTag } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { storageDeadline } from "@/lib/deadline";
import type { TKey } from "@/lib/i18n/extra";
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
  const { items, hydrated, fmtDate, toggleClaim, addComment, ts } = useApp();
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
              <Row icon={Calendar} k="item_date">{fmtDate(item.date, { year: "numeric", month: "short", day: "numeric" })}</Row>
              {isFound && hydrated && (
                <Row icon={CalendarClock} k="item_deadline">
                  {fmtDate(storageDeadline(new Date(`${item.date}T00:00:00`)), { year: "numeric", month: "long", day: "numeric" })}
                </Row>
              )}
            </dl>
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

      <section className="mt-6" aria-labelledby="comments-h">
        <h2 id="comments-h" className="mb-3 flex items-center gap-2 text-lg text-ink">
          <MessageCircle className="size-5" aria-hidden /> <Tx k="item_comments" /> <span className="text-sm text-muted-foreground">{item.comments.length}</span>
        </h2>
        {item.comments.length === 0 ? (
          <p className="text-sm text-muted-foreground"><Tx k="item_noComments" /></p>
        ) : (
          <ul className="space-y-2">
            {item.comments.map((c) => (
              <li key={c.id} className={cn("flex", c.by === "me" && "justify-end")}>
                <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", c.by === "me" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card text-ink shadow-soft")}>
                  <p className="mb-0.5 text-[0.7rem] font-bold opacity-75">
                    <Tx k={c.by === "me" ? "item_byYou" : "item_byFriend"} /> · {fmtDate(c.date)}
                  </p>
                  <p className="whitespace-pre-wrap"><Loc v={c.text} /></p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-4 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t) return;
            addComment(item.id, t);
            setText("");
          }}
        >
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
