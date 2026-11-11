import { createFileRoute, Link } from "@tanstack/react-router";
import { HandHeart, HelpCircle, MapPin, MessageCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { ItemImage, KaeruSays, PageTitle, StatusBadge } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/whose")({
  head: () => ({
    meta: [
      { title: "これ誰の？ — OKAERI" },
      { name: "description", content: "名前のない落とし物・提出物をみんなに問いかける掲示板。心当たりがあれば「これ私かも！」。" },
      { property: "og:title", content: "これ誰の？ — OKAERI" },
      { property: "og:description", content: "名前のない落とし物・提出物の持ち主をみんなで探す掲示板。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WhosePage,
});

function WhosePage() {
  const { items, toggleClaim, ts, fmtDate } = useApp();
  const list = items.filter((i) => i.whose);
  return (
    <div>
      <PageTitle k="whose_title" desc="whose_desc" icon={HelpCircle} />
      <KaeruSays k="kaeru_whose" className="mb-6" />
      <ul className="grid gap-4 sm:grid-cols-2">
        {list.map((it) => (
          <li key={it.id} className="card-soft overflow-hidden">
            <Link to="/items/$id" params={{ id: it.id }} className="block">
              <div className="relative">
                <ItemImage item={it} className="aspect-[16/9]" />
                <StatusBadge status={it.status} className="absolute left-3 top-3 shadow-soft" />
              </div>
              <div className="space-y-1 px-4 pt-3">
                <h2 className="text-base text-ink"><Loc v={it.title} /></h2>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden /> <Loc v={it.place} /> · {fmtDate(it.date)}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-3 px-4 pb-4 pt-3">
              <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <Users className="size-4" aria-hidden /> <Tx k="whose_count" vars={{ n: it.claims }} />
              </span>
              {it.comments.length > 0 && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MessageCircle className="size-4" aria-hidden /> {it.comments.length}
                </span>
              )}
              <button
                type="button"
                aria-pressed={!!it.claimedByMe}
                onClick={() => {
                  if (toggleClaim(it.id)) toast.success(ts("whose_meDone"));
                }}
                className={cn(
                  "ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors",
                  it.claimedByMe ? "bg-found-soft text-found-strong" : "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                <HandHeart className="size-4" aria-hidden />
                <Tx k={it.claimedByMe ? "whose_meDone" : "whose_me"} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
