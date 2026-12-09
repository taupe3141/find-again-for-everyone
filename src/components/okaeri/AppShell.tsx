import { Link } from "@tanstack/react-router";
import {
  Bell,
  ClipboardList,
  MessageCircleQuestion,
  PenLine,
  PlusCircle,
  Search,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/okaeri/Logo";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { FuriganaToggle, LangPicker, SizePicker } from "./DisplayControls";
import { LoginScreen } from "./LoginScreen";
import { Walkthrough } from "./Walkthrough";

// すでに extra.ts に定義されているキーだけを使用
const NAV: { to: string; k: TKey; icon: typeof Search }[] = [
  { to: "/", k: "nav_search", icon: Search },
  { to: "/board", k: "nav_whose", icon: MessageCircleQuestion },
  { to: "/post", k: "nav_post", icon: PlusCircle },
  { to: "/handwriting", k: "nav_ai", icon: PenLine },
];

// DisplayControls.tsx の既存パーツをまとめたポップオーバー
function DisplayPopover() {
  const { ts } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={ts("a11y_size")}
        className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-muted"
      >
        <SlidersHorizontal className="size-5" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-72 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-lg">
          <LangPicker compact />
          <SizePicker />
          <FuriganaToggle />
        </div>
      )}
    </div>
  );
}

function Header() {
  const { user, isTeacher, notices, settings, updateSettings, ts } = useApp();
  const unread = notices.filter((n) => !n.read).length;
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="OKAERI">
          <LogoMark className="size-8" />
          <span className="font-display text-lg font-bold tracking-wide text-ink">OKAERI</span>
        </Link>
        <nav aria-label={ts("nav_main")} className="ml-6 hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-ink data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
            >
              <Tx k={n.k} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center">
          {isTeacher && (
            <Link
              to="/staff"
              className="mr-1 inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm"
            >
              <ClipboardList className="size-4" aria-hidden /> <Tx k="staff_nav" />
            </Link>
          )}
          {user && (
            <Link
              to="/settings"
              className="mr-1 hidden max-w-40 truncate rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary sm:inline-block"
            >
              {user.cls} {user.name}
            </Link>
          )}
          {settings.lang === "ja" && (
            <button
              type="button"
              onClick={() => updateSettings({ furigana: !settings.furigana })}
              aria-pressed={settings.furigana}
              className="mr-1 rounded-full border border-border px-2.5 py-1 text-xs font-bold text-ink hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              ふりがな {settings.furigana ? "ON" : "OFF"}
            </button>
          )}
          <DisplayPopover />
          <Link
            to="/notices"
            aria-label={`${ts("nav_notices")}${unread ? ` (${unread})` : ""}`}
            className="relative inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-muted"
          >
            <Bell className="size-5" aria-hidden />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-lost px-1 text-[0.65rem] font-bold leading-4 text-primary-foreground">
                {unread}
              </span>
            )}
          </Link>
          <Link
            to="/settings"
            aria-label={ts("nav_settings")}
            className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-muted"
          >
            <Settings className="size-5" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const { ts, isTeacher } = useApp();

  // 先生の場合は下部ナビに「台帳」を含める（5項目）、生徒は4項目
  const navItems = isTeacher
    ? [
        { to: "/", k: "nav_search" as TKey, icon: Search },
        { to: "/board", k: "nav_whose" as TKey, icon: MessageCircleQuestion },
        { to: "/post", k: "nav_post" as TKey, icon: PlusCircle },
        { to: "/staff", k: "staff_nav" as TKey, icon: ClipboardList },
        { to: "/handwriting", k: "nav_ai" as TKey, icon: PenLine },
      ]
    : NAV;

  return (
    <nav
      aria-label={ts("nav_main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className={`mx-auto grid max-w-lg ${isTeacher ? "grid-cols-5" : "grid-cols-4"}`}>
        {navItems.map((n) => {
          const Icon = n.icon;
          const center = n.to === "/post";
          return (
            <li key={n.to}>
              <Link
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="group flex flex-col items-center gap-0.5 px-1 py-2 text-[0.68rem] font-bold leading-tight text-muted-foreground data-[status=active]:text-primary"
              >
                {center ? (
                  <span className="-mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
                    <Icon className="size-6" aria-hidden />
                  </span>
                ) : (
                  <Icon className="size-5" aria-hidden />
                )}
                <span className="text-center">
                  <Tx k={n.k} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { ts, user, hydrated } = useApp();
  const needLogin = hydrated && !user;
  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {ts("skipToContent")}
      </a>
      <Header />
      <main id="main" className="mx-auto max-w-5xl px-4 pb-28 pt-5 md:pb-16">
        {needLogin ? <LoginScreen /> : children}
      </main>
      {!needLogin && <BottomNav />}
      {!needLogin && <Walkthrough />}
    </div>
  );
}