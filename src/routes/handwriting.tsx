import { useState, useRef, useId } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  PenLine,
  Search,
  UserPlus,
  RefreshCw,
  Sparkles,
  Loader2,
  Trash2,
  Pencil,
  ImagePlus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageTitle, KaeruSays } from "@/components/okaeri/bits";
import { DrawPad, type DrawPadHandle } from "@/components/okaeri/DrawPad";
import { Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS, SPECIAL_PLACES } from "@/lib/classrooms";
import { compareHandwriting } from "@/lib/ai.functions";
import {
  ownSamples,
  rankHandwriting,
  type ScoredHandwriting,
} from "@/lib/handwriting";
import type { TKey } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/handwriting")({
  component: HandwritingPage,
});

type RankedMatch = ReturnType<typeof rankHandwriting>[number];

const PROMPTS: TKey[] = ["hw_prompt1", "hw_prompt2", "hw_prompt3", "hw_prompt4", "hw_prompt5"];
const FORTUNES: TKey[] = ["hw_fortune1", "hw_fortune2", "hw_fortune3"];

function PhotoButton({ onPick }: { onPick: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" && onPick(reader.result);
          reader.readAsDataURL(f);
          e.target.value = "";
        }}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()} className="rounded-full">
        <ImagePlus className="size-4 mr-1" aria-hidden />
        <Tx k="hw_upload" />
      </Button>
    </>
  );
}

function HandwritingPage() {
  const { samples, user, addSample, removeSample, ts, settings } = useApp();
  const runCompareFn = useServerFn(compareHandwriting);
  const [tab, setTab] = useState<"search" | "register">("search");

  // 調べる（照合）状態
  const [targetPhoto, setTargetPhoto] = useState<string>();
  const [targetInk, setTargetInk] = useState(false);
  const targetPad = useRef<DrawPadHandle>(null);
  const [foundPlace, setFoundPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<RankedMatch[] | null>(null);

  // 登録状態
  const [promptIndex, setPromptIndex] = useState(0);
  const [regPhoto, setRegPhoto] = useState<string>();
  const [regInk, setRegInk] = useState(false);
  const regPad = useRef<DrawPadHandle>(null);
  const [editing, setEditing] = useState<string>();
  const [fortune, setFortune] = useState<TKey>();

  const placeSelectId = useId();
  const mine = user ? ownSamples(samples, user.id) : [];

  // 照合の実行
  const runSearch = async () => {
    const query = targetPhoto || targetPad.current?.toDataUrl();
    if (!query) return;

    if (samples.length === 0) {
      toast.error("比較できる筆跡サンプルがまだ登録されていません");
      return;
    }

    setBusy(true);
    setMatches(null);

    try {
      const candidates = samples.map((s) => ({ id: s.id, image: s.image }));
      const BATCH = 8;
      const allResults: ScoredHandwriting[] = [];

      for (let i = 0; i < candidates.length; i += BATCH) {
        const slice = candidates.slice(i, i + BATCH);
        const res = await runCompareFn({
          data: {
            target: query,
            samples: slice,
            lang: settings.lang,
          },
        });
        if (res.error) {
          throw new Error(res.error);
        }
        allResults.push(...res.matches);
      }

      const ranked = rankHandwriting(allResults, samples, foundPlace);
      setMatches(ranked);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`筆跡照合エラー: ${msg}`);
      setMatches([]);
    } finally {
      setBusy(false);
    }
  };

  // 登録の実行
  const handleRegister = () => {
    const img = regPhoto || regPad.current?.toDataUrl();
    if (!img) return;

    addSample(img, editing);

    setRegPhoto(undefined);
    regPad.current?.clear();
    setRegInk(false);
    setEditing(undefined);

    const picked = FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? "hw_fortune1";
    setFortune(picked);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* 画面見出し */}
      <PageTitle k="hw_title" desc="hw_desc" icon={PenLine} />

      {/* 安心表示カード */}
      <div className="rounded-2xl border border-sky/30 bg-sky-soft/60 p-4 space-y-2 text-xs text-ink">
        <div className="flex items-start gap-2">
          <ShieldCheck className="size-4 shrink-0 text-primary mt-0.5" aria-hidden />
          <p className="leading-relaxed">
            <Tx k="hw_disclaimer" />
          </p>
        </div>
        <p className="text-muted-foreground leading-normal pl-6">
          <Tx k="hw_privacy" />
        </p>
      </div>

      {/* タブ切り替えボタン */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "search"}
          onClick={() => setTab("search")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all",
            tab === "search" ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-ink"
          )}
        >
          <Search className="size-4" aria-hidden />
          <span>🔍 <Tx k="hw_tabSearch" /></span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "register"}
          onClick={() => setTab("register")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all",
            tab === "register" ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-ink"
          )}
        >
          <UserPlus className="size-4" aria-hidden />
          <span>✍️ <Tx k="hw_tabRegister" /></span>
          {mine.length > 0 && (
            <span className="ml-1 rounded-full bg-found-soft px-2 py-0.5 text-xs text-found-strong">
              {mine.length}
            </span>
          )}
        </button>
      </div>

      {/* タブ1: 誰の字か調べる */}
      {tab === "search" && (
        <section aria-labelledby="target-h" className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div>
            <h2 id="target-h" className="flex items-center gap-2 text-lg font-bold text-ink">
              <Search className="size-5 text-primary" aria-hidden />
              <Tx k="hw_target" />
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              <Tx k="hw_about" />
            </p>
          </div>

          <KaeruSays k="say_fukurou" who="fukurou" pose={busy || matches ? "magnifier" : undefined} />

          {/* 写真または手書きパレット */}
          <div className="space-y-2">
            {targetPhoto ? (
              <div className="relative rounded-2xl border border-border overflow-hidden bg-muted/40 p-2 text-center">
                <img src={targetPhoto} alt="query" className="mx-auto max-h-56 object-contain rounded-xl" />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTargetPhoto(undefined);
                    setMatches(null);
                  }}
                  className="absolute right-3 top-3 rounded-full"
                >
                  <Trash2 className="size-4 mr-1" aria-hidden />
                  <Tx k="match_clear" />
                </Button>
              </div>
            ) : (
              <DrawPad ref={targetPad} onInk={(has) => { setTargetInk(has); setMatches(null); }} />
            )}

            <div className="flex items-center justify-between pt-1">
              <PhotoButton onPick={(url) => { setTargetPhoto(url); setMatches(null); }} />
              <span className="text-xs text-muted-foreground"><Tx k="hw_or" /></span>
            </div>
          </div>

          {/* 拾得場所 */}
          <div className="space-y-1 pt-2">
            <label htmlFor={placeSelectId} className="block text-xs font-bold text-ink">
              <Tx k="hw_place" />
            </label>
            <select
              id={placeSelectId}
              value={foundPlace}
              onChange={(e) => setFoundPlace(e.target.value)}
              className="w-full rounded-xl border border-input bg-background p-2.5 text-sm text-ink"
            >
              <option value="">{ts("hw_placeUnknown")}</option>
              <optgroup label={ts("post_classrooms")}>
                {CLASSROOMS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </optgroup>
              <optgroup label={ts("post_otherPlaces")}>
                {SPECIAL_PLACES.map((p) => (
                  <option key={p} value={ts(p)}>{ts(p)}</option>
                ))}
              </optgroup>
            </select>
            <p className="text-[11px] text-muted-foreground"><Tx k="hw_placeHint" /></p>
          </div>

          {/* 照合ボタン */}
          <Button
            type="button"
            disabled={busy || (!targetPhoto && !targetInk)}
            onClick={runSearch}
            className="w-full rounded-full py-6 text-base font-bold"
          >
            {busy ? <Loader2 className="size-5 mr-2 animate-spin" aria-hidden /> : <Search className="size-5 mr-2" aria-hidden />}
            <Tx k={busy ? "match_running" : "hw_run"} />
          </Button>

          {/* 照合結果 */}
          {matches && (
            <div className="space-y-3 pt-3 border-t border-border">
              <h3 className="text-sm font-bold text-ink"><Tx k="hw_results" /></h3>
              {matches.length === 0 ? (
                <p className="text-xs text-muted-foreground"><Tx k="hw_need" /></p>
              ) : (
                <div className="space-y-2">
                  {matches.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-muted/40 p-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold text-ink">{m.cls} {m.name}</p>
                        {m.sameClass && (
                          <p className="text-xs font-bold text-found-strong"><Tx k="hw_classHint" /></p>
                        )}
                        {m.reason && (
                          <p className="text-xs text-muted-foreground">{m.reason}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          {ts("match_score", { n: Math.round(m.score) })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* タブ2: 自分の字を登録する */}
      {tab === "register" && (
        <section aria-labelledby="reg-h" className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div>
            <h2 id="reg-h" className="flex items-center gap-2 text-lg font-bold text-ink">
              <UserPlus className="size-5 text-found-strong" aria-hidden />
              <Tx k="hw_regTitle" />
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              <Tx k="hw_regDesc" />
            </p>
          </div>

          {/* おみくじ結果表示 */}
          {fortune && (
            <div className="rounded-2xl border border-accent/40 bg-accent-soft/60 p-4 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-accent">
                <Sparkles className="size-4" aria-hidden />
                <span><Tx k="hw_fortune" /></span>
              </div>
              <p className="text-sm font-bold text-ink"><Tx k={fortune} /></p>
              <p className="text-[10px] text-muted-foreground"><Tx k="hw_fortuneNote" /></p>
            </div>
          )}

          {/* お題切り替え */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-ink"><Tx k="hw_prompt" /></span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground"
                onClick={() => setPromptIndex((i) => (i + 1) % PROMPTS.length)}
              >
                <RefreshCw className="size-3 mr-1" aria-hidden />
                <Tx k="hw_promptNext" />
              </Button>
            </div>
            <p className="rounded-xl bg-muted/60 p-2.5 text-xs font-bold text-ink">
              <Tx k={PROMPTS[promptIndex] ?? "hw_prompt1"} />
            </p>
          </div>

          {/* 写真または手書きパレット */}
          <div className="space-y-2">
            {regPhoto ? (
              <div className="relative rounded-2xl border border-border overflow-hidden bg-muted/40 p-2 text-center">
                <img src={regPhoto} alt="sample" className="mx-auto max-h-56 object-contain rounded-xl" />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setRegPhoto(undefined)}
                  className="absolute right-3 top-3 rounded-full"
                >
                  <Trash2 className="size-4 mr-1" aria-hidden />
                  <Tx k="match_clear" />
                </Button>
              </div>
            ) : (
              <DrawPad ref={regPad} onInk={setRegInk} />
            )}

            <div className="flex items-center justify-between pt-1">
              <PhotoButton onPick={setRegPhoto} />
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(undefined);
                    setRegPhoto(undefined);
                    regPad.current?.clear();
                    setRegInk(false);
                  }}
                  className="text-xs text-muted-foreground"
                >
                  <Tx k="hw_cancel" />
                </Button>
              )}
            </div>
          </div>

          {/* 登録・更新ボタン */}
          <Button
            type="button"
            disabled={!regPhoto && !regInk}
            onClick={handleRegister}
            className="w-full rounded-full py-6 text-base font-bold"
          >
            <UserPlus className="size-5 mr-2" aria-hidden />
            <Tx k={editing ? "hw_update" : "hw_save"} />
          </Button>

          {/* 登録済みサンプル一覧 */}
          <div className="space-y-3 pt-3 border-t border-border">
            <h3 className="text-sm font-bold text-ink">
              <Tx k="hw_count" vars={{ n: mine.length }} />
            </h3>
            {mine.length === 0 ? (
              <p className="text-xs text-muted-foreground"><Tx k="hw_need" /></p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {mine.map((s, idx) => (
                  <div key={s.id} className="relative rounded-2xl border border-border bg-card p-2 text-center shadow-xs">
                    <img src={s.image} alt={`sample-${idx}`} className="h-24 w-full object-contain rounded-xl bg-muted/30" />
                    <div className="mt-2 flex items-center justify-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => {
                          setEditing(s.id);
                          setRegPhoto(s.image);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        <Pencil className="size-3.5 text-muted-foreground" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-lost-strong"
                        onClick={() => {
                          removeSample(s.id);
                          if (editing === s.id) {
                            setEditing(undefined);
                            setRegPhoto(undefined);
                          }
                        }}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}