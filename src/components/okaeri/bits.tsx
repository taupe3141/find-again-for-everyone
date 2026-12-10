import {
  Backpack,
  CreditCard,
  CupSoda,
  Headphones,
  HelpCircle,
  Hourglass,
  Music,
  Package,
  PackageCheck,
  PencilRuler,
  Search,
  Shield,
  Shirt,
  Umbrella,
  Home as HomeIcon,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import kaeru from "@/assets/kaeru.png";
import tsubame from "@/assets/tsubame.png";
import fukurou from "@/assets/fukurou.png";
import inu from "@/assets/inu.png";

import swallowCamera from "@/assets/swallow-camera-transparent.png.asset.json";
import dogNotebook from "@/assets/dog-notebook-transparent.png.asset.json";
import owlMagnifier from "@/assets/owl-magnifier-transparent.png.asset.json";
import dogSmile from "@/assets/dog-smile-transparent.png.asset.json";
export const POSE_SRC = { camera: swallowCamera.url, notebook: dogNotebook.url, magnifier: owlMagnifier.url, smile: dogSmile.url };
export type Mascot = "kaeru" | "tsubame" | "fukurou" | "inu";
export const MASCOT_SRC: Record<Mascot, string> = { kaeru, tsubame, fukurou, inu };
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { IMAGES } from "@/lib/seed";
import type { Category, Item, ItemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  electronics: Headphones,
  card: CreditCard,
  stationery: PencilRuler,
  clothing: Shirt,
  bottle: CupSoda,
  bag: Backpack,
  umbrella: Umbrella,
  music: Music,
  other: Package,
};

const STATUS: Record<ItemStatus, { icon: LucideIcon; cls: string; k: TKey }> = {
  storing: { icon: PackageCheck, cls: "bg-found-soft text-found-strong border-found", k: "st_storing" },
  pending: { icon: Hourglass, cls: "bg-accent-soft text-ink border-accent", k: "st_pending" },
  returned: { icon: HomeIcon, cls: "bg-primary-soft text-primary border-primary", k: "st_returned" },
  searching: { icon: Search, cls: "bg-lost-soft text-lost-strong border-lost", k: "st_searching" },
};

/** Status is always icon + text + color (never color alone). */
export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold",
        s.cls,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <Tx k={s.k} />
    </span>
  );
}

export function Tag({ icon: Icon, children, tone = "muted" }: { icon: LucideIcon; children: ReactNode; tone?: "muted" | "sky" | "accent" }) {
  const cls = {
    muted: "bg-muted text-muted-foreground",
    sky: "bg-sky-soft text-ink",
    accent: "bg-accent-soft text-ink",
  }[tone];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", cls)}>
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}

export function WhoseTag() {
  return (
    <Tag icon={HelpCircle} tone="sky">
      <Tx k="filter_whose" />
    </Tag>
  );
}

export function ValuableTag() {
  return (
    <Tag icon={Shield} tone="accent">
      <Tx k="valuable" />
    </Tag>
  );
}

export function itemImageSrc(item: Item): string | undefined {
  return item.imageData ?? (item.imageKey ? IMAGES[item.imageKey] : undefined);
}

export function ItemImage({ item, className }: { item: Item; className?: string }) {
  const { locPlain, isTeacher } = useApp();
  const src = itemImageSrc(item);
  const Icon = CATEGORY_ICON[item.category];
  const shouldBlur = Boolean(item.valuable && !isTeacher);

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {src ? (
        <img
          src={src}
          alt={locPlain(item.title)}
          loading="lazy"
          className={cn("h-full w-full object-cover", shouldBlur && "scale-110 blur-xl")}
        />
      ) : item.handwriting && !item.valuable ? (
        <div className="flex h-full w-full items-center justify-center bg-card p-3 [background-image:repeating-linear-gradient(transparent_0_1.4rem,var(--color-sky-soft)_1.4rem_calc(1.4rem+1px))]">
          <span className="font-hand text-xl text-ink -rotate-2">{item.handwriting}</span>
        </div>
      ) : (
        <div className={cn("flex h-full w-full items-center justify-center", item.kind === "lost" ? "bg-lost-soft" : "bg-found-soft")}>
          {!item.valuable && <Icon className={cn("size-12", item.kind === "lost" ? "text-lost-strong" : "text-found-strong")} aria-hidden />}
        </div>
      )}
      {item.valuable && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/30">
          <span className="flex size-12 items-center justify-center rounded-full bg-card shadow-soft">
            <Shield className="size-6 text-ink" aria-hidden />
          </span>
        </div>
      )}
    </div>
  );
}

export function KaeruSays({
  k,
  className,
  children,
  who = "kaeru",
  pose,
}: {
  pose?: keyof typeof POSE_SRC | undefined;
  k: TKey;
  className?: string | undefined;
  children?: ReactNode;
  who?: Mascot;
}) {
  const fallback = MASCOT_SRC[who] ?? kaeru;
  const initial = pose && POSE_SRC[pose] ? POSE_SRC[pose] : fallback;
  const [src, setSrc] = useState(initial);

  useEffect(() => {
    setSrc(pose && POSE_SRC[pose] ? POSE_SRC[pose] : fallback);
  }, [pose, who, fallback]);

  return (
    <div className={cn("flex items-end gap-3", className)}>
      <span className="flex size-16 shrink-0 items-end justify-center sm:size-[4.5rem]">
        <img
          src={src}
          alt=""
          onError={() => setSrc(fallback)}
          className="max-h-full max-w-full object-contain"
        />
      </span>
      <div className="relative flex-1 rounded-2xl rounded-bl-sm border border-found/40 bg-found-soft px-4 py-3 text-sm">
        <p className="text-ink">
          <Tx k={k} />
        </p>
        {children}
      </div>
    </div>
  );
}

export function PageTitle({ k, desc, icon: Icon }: { k: TKey; desc?: TKey | undefined; icon?: LucideIcon | undefined }) {
  return (
    <header className="mb-5">
      <h1 className="flex items-center gap-2 text-2xl text-ink">
        {Icon && <Icon className="size-6 text-primary" aria-hidden />}
        <Tx k={k} />
      </h1>
      {desc && (
        <p className="mt-1 text-sm text-muted-foreground">
          <Tx k={desc} />
        </p>
      )}
    </header>
  );
}

export function Chip({
  active,
  onClick,
  children,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  icon?: LucideIcon | undefined;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
        active ? "border-ink bg-ink text-primary-foreground" : "border-border bg-card text-ink hover:bg-muted",
      )}
    >
      {Icon && <Icon className="size-4" aria-hidden />}
      {children}
    </button>
  );
}