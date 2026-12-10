import { Link } from "@tanstack/react-router";
import {
  Bell,
  ClipboardList,
  HelpCircle,
  Home,
  PenLine,
  PlusCircle,
  Search,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import type { ReactNode } from "react";
import { LogoMark } from "./Logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";
import { FuriganaToggle, LangPicker, SizePicker } from "./DisplayControls";
import { LoginScreen } from "./LoginScreen";
import { Walkthrough } from "./Walkthrough";

// 生徒用ナビゲーション（「発信する」が中央）
const STUDENT_NAV: { to: string; k: TKey; icon: typeof Home }[] = [
  { to: "/", k: "nav_home", icon: Home },
  { to: "/search", k: "nav_search", icon: Search },
  { to: "/post", k: "nav_post", icon: PlusCircle },
  { to: "/whose", k: "nav_whose", icon: HelpCircle },
  { to: "/handwriting", k: "nav_ai", icon: PenLine },
];

// 先生用下部ナビゲーション（「台帳」が中央）
const TEACHER_NAV: { to: string; k: TKey; icon: typeof Home }[] = [
  { to: "/", k: "nav_home", icon: Home },
  { to: "/search", k: "nav_search", icon: Search },
  { to: "/staff", k: "staff_nav", icon: ClipboardList },
  { to: "/post", k: "nav_post", icon: PlusCircle },
  { to: "/handwriting", k: "nav_ai", icon: PenLine },
];

// 先生用PC上部ナビ（全画面表示時：台帳を含めたフルナビ）
const TEACHER_DESKTOP_NAV: { to: string; k: TKey; icon: typeof Home }[] = [
  { to: "/", k: "nav_home", icon: Home },
  { to: "/search", k: "nav_search", icon: Search },
  { to: "/staff", k: "staff_nav", icon: ClipboardList },
  { to: "/post", k: "nav_post", icon: PlusCircle },
  { to: "/whose", k: "nav_whose", icon: HelpCircle },
  { to: "/handwriting", k: "nav_ai", icon: PenLine },
];

function DisplayPopover() {
  const { ts } = useApp();
  return (
    <Popover>
      <PopoverTrigger
        aria-label={ts("a11y_title")}
        className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-muted"
      >
        <SlidersHorizontal className="size-5" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3 rounded-2xl">
        <p className="font-display text-base font-bold text-ink">
          <Tx k="a11y_title" />
        </p>
        <SizePicker />
        <FuriganaToggle />
        <LangPicker compact />
      </PopoverContent>
    </Popover>
  );
}

function Header() {
  const { notices, settings, updateSettings, ts, user, isTeacher } = useApp();
  const unread = notices.filter((n) => !n.read).length;
  // 先生なら上部ナビにも「台帳」を含める
  const desktopNav = isTeacher ? TEACHER_DESKTOP_NAV : STUDENT_NAV;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="OKAERI">
          <LogoMark className="size-9" />
          <span className="font-display text-lg font-bold tracking-wide text-ink">OKAERI</span>
        </Link>
        <nav aria-label={ts("nav_main")} className="ml-6 hidden items-center gap-1 md:flex">
          {desktopNav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-bold transition-all",
                n.to === "/staff"
                  ? "bg-ink/10 text-ink hover:bg-ink hover:text-primary-foreground data-[status=active]:bg-ink data-[status=active]:text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-ink data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
              )}
            >
              <Tx k={n.k} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center">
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
  // 先生なら先生用（台帳が中央）、生徒なら生徒用（発信が中央）
  const navItems = isTeacher ? TEACHER_NAV : STUDENT_NAV;

  return (
    <nav
      aria-label={ts("nav_main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {navItems.map((n) => {
          const Icon = n.icon;
          // 先生は「台帳」、生徒は「発信する」が中央の丸ボタン
          const center = isTeacher ? n.to === "/staff" : n.to === "/post";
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