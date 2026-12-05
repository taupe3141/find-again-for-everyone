import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CalendarClock, CheckCheck, HandHeart, MessageCircle, Send, Sparkles } from "lucide-react";
import { POSE_SRC, PageTitle } from "@/components/okaeri/bits";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import type { NoticeType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notices")({
  head: () => ({
    meta: [
      { title: "お知らせ — OKAERI" },
      { name: "description", content: "心当たり・コメント・保管期限のお知らせ。" },
      { property: "og:title", content: "お知らせ — OKAERI" },
      { property: "og:description", content: "心当たり・コメント・保管期限のお知らせ。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NoticesPage,
});

const META: Record<NoticeType, { k: TKey; icon: typeof Bell; cls: string }> = {
  match: { k: "notice_match", icon: Sparkles, cls: "bg-found-soft text-found-strong" },
  matchFound: { k: "notice_matchFound", icon: Sparkles, cls: "bg-found-soft text-found-strong" },
  deadline: { k: "notice_deadline", icon: CalendarClock, cls: "bg-accent-soft text-ink" },
  comment: { k: "notice_comment", icon: MessageCircle, cls: "bg-sky-soft text-ink" },
  claim: { k: "notice_claim", icon: HandHeart, cls: "bg-primary-soft text-primary" },
  posted: { k: "notice_posted", icon: Send, cls: "bg-muted text-ink" },
};

function NoticesPage() {
  const { notices, markAllRead, markRead, fmtDate } = useApp();
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-start justify-between gap-3">
        <PageTitle k="notice_title" icon={Bell} />
        {notices.some((n) => !n.read) && (
          <button type="button" onClick={markAllRead} className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-ink hover:bg-muted">
            <CheckCheck className="size-4" aria-hidden /> <Tx k="notice_readAll" />
          </button>
        )}
      </div>
      {notices.length === 0 ? (
        <p className="text-sm text-muted-foreground"><Tx k="notice_empty" /></p>
      ) : (
        <ul className="space-y-2">
          {notices.map((n) => {
            const m = META[n.type];
            const Icon = m.icon;
            const body = (
              <>
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", m.cls)}>{n.type === "match" || n.type === "matchFound" ? <img src={POSE_SRC.smile} alt="" className="h-full w-full object-contain" /> : <Icon className="size-5" aria-hidden />}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm text-ink", !n.read && "font-bold")}><Tx k={m.k} /></span>
                  <span className="block text-xs text-muted-foreground">{fmtDate(n.date)}{n.score ? <> · <Tx k="match_score" vars={{ n: n.score }} /></> : null}</span>
                </span>
                {!n.read && (
                  <span className="shrink-0 rounded-full bg-lost px-2 py-0.5 text-[0.7rem] font-bold text-primary-foreground"><Tx k="notice_new" /></span>
                )}
              </>
            );
            const cls = cn("card-soft flex items-center gap-3 p-3", !n.read && "border-primary/40");
            return (
              <li key={n.id}>
                {n.itemId ? (
                  <Link to="/items/$id" params={{ id: n.itemId }} onClick={() => markRead(n.id)} className={cn(cls, "hover:bg-muted/40")}>{body}</Link>
                ) : (
                  <button type="button" onClick={() => markRead(n.id)} className={cn(cls, "w-full text-left")}>{body}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
