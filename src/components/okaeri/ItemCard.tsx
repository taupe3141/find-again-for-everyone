import { Link } from "@tanstack/react-router";
import { MapPin, MessageCircle } from "lucide-react";
import { Loc, useApp } from "@/lib/app-state";
import type { Item } from "@/lib/types";
import { ItemImage, StatusBadge, ValuableTag, WhoseTag } from "./bits";

export function ItemCard({ item }: { item: Item }) {
  const { fmtDate } = useApp();
  return (
    <Link
      to="/items/$id"
      params={{ id: item.id }}
      className="group card-soft flex w-full flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
    >
      <div className="relative">
        <ItemImage item={item} className="aspect-[4/3]" />
        <StatusBadge status={item.status} className="absolute left-2 top-2 shadow-soft" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink">
          <Loc v={item.title} />
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">
            <Loc v={item.place} />
          </span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {item.whose && <WhoseTag />}
          {item.valuable && <ValuableTag />}
          <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
            {item.comments.length > 0 && (
              <span className="flex items-center gap-0.5">
                <MessageCircle className="size-3.5" aria-hidden />
                {item.comments.length}
              </span>
            )}
            {fmtDate(item.date)}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ItemGrid({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((it) => (
        <li key={it.id} className="flex">
          <div className="flex w-full">
            <ItemCard item={it} />
          </div>
        </li>
      ))}
    </ul>
  );
}
