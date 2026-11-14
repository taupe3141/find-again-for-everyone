import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, LogOut, Settings } from "lucide-react";
import { FuriganaToggle, LangPicker, SizePicker } from "@/components/okaeri/DisplayControls";
import { PageTitle } from "@/components/okaeri/bits";
import { Tx, useApp } from "@/lib/app-state";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "設定 — OKAERI" },
      { name: "description", content: "ことば（8言語）、文字の大きさ、ふりがなの設定。" },
      { property: "og:title", content: "設定 — OKAERI" },
      { property: "og:description", content: "ことば・文字の大きさ・ふりがなの設定。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { updateSettings, user, logout, ts } = useApp();
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle k="set_title" icon={Settings} />
      {user && (
        <div className="card-soft mb-4 flex items-center justify-between gap-3 p-4">
          <p className="text-sm font-bold text-ink">{ts("login_as", { n: `${user.cls} ${user.name}` })}</p>
          <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-bold text-ink hover:bg-muted">
            <LogOut className="size-4" aria-hidden /> <Tx k="login_logout" />
          </button>
        </div>
      )}
      <div className="card-soft space-y-5 p-5">
        <LangPicker />
        <SizePicker />
        <FuriganaToggle />
      </div>
      <button
        type="button"
        onClick={() => updateSettings({ guideSeen: false })}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-3 font-bold text-ink hover:bg-muted"
      >
        <BookOpen className="size-5" aria-hidden /> <Tx k="set_guide" />
      </button>
    </div>
  );
}
