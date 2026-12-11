import { useState, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  HelpCircle,
  MapPin,
  Megaphone,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import kaeru from "@/assets/kaeru.png";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DrawPad, type DrawPadHandle } from "@/components/okaeri/DrawPad";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";
import { FuriganaToggle, LangPicker, SizePicker } from "./DisplayControls";

const STEPS: { t: TKey; b: TKey; icon?: typeof Megaphone }[] = [
  { t: "wt_1t", b: "wt_1b" },
  { t: "wt_2t", b: "wt_2b", icon: Megaphone },
  { t: "wt_3t", b: "wt_3b", icon: Users },
  { t: "wt_4t", b: "wt_4b", icon: PenLine },
];

const PROMPTS: TKey[] = ["hw_prompt1", "hw_prompt2", "hw_prompt3", "hw_prompt4", "hw_prompt5"];
const FORTUNES: TKey[] = ["hw_fortune1", "hw_fortune2", "hw_fortune3"];

/** First-visit guide by Kaeru-sensei with interactive Mini-UIs. */
export function Walkthrough() {
  const navigate = useNavigate();
  const { hydrated, settings, updateSettings, addSample, ts } = useApp();
  const [step, setStep] = useState(0);

  // Step 4 (筆跡登録) の状態
  const [promptIdx, setPromptIdx] = useState(0);
  const [ink, setInk] = useState(false);
  const [done, setDone] = useState(false);
  const [fortune, setFortune] = useState<TKey>();
  const padRef = useRef<DrawPadHandle>(null);

  const open = hydrated && !settings.guideSeen;
  const close = () => {
    updateSettings({ guideSeen: true });
    setStep(0);
    void navigate({ to: "/" });
  };

  const s = STEPS[step] ?? STEPS[0];
  if (!s) return null;
  const last = step === STEPS.length - 1;
  const Icon = s.icon;

  const handleRegister = () => {
    const img = padRef.current?.toDataUrl();
    if (!img) return;
    addSample(img);
    setDone(true);
    const picked = FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? "hw_fortune1";
    setFortune(picked);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border-0 p-0 sm:max-w-md">
        {/* ヘッダーエリア */}
        <div className="flex items-end gap-3 rounded-t-3xl bg-found-soft px-5 pt-5">
          <span className="flex size-20 shrink-0 items-end justify-center translate-y-1 sm:size-24">
            <img src={kaeru} alt="" className="h-auto max-h-full w-auto max-w-full object-contain" />
          </span>
          <div className="min-w-0 pb-3">
            <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl text-ink font-bold">
              {Icon && <Icon className="size-5 text-primary" aria-hidden />}
              <Tx k={s.t} />
            </DialogTitle>
          </div>
        </div>

        <div className="space-y-4 px-5 pb-5 pt-3">
          <DialogDescription className="text-xs sm:text-sm text-ink leading-relaxed">
            <Tx k={s.b} />
          </DialogDescription>

          {/* Step 0: 表示・言語設定 ミニUI */}
          {step === 0 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-3">
              <LangPicker compact />
              <SizePicker />
              <FuriganaToggle />
            </div>
          )}

          {/* Step 1: 発信画面のミニチュアUI */}
          {step === 1 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                  <Megaphone className="size-3.5 text-primary" />
                  <Tx k="nav_post" /> (プレビュー)
                </span>
                <span className="rounded-full bg-found-soft px-2 py-0.5 text-[10px] font-bold text-found-strong">
                  <Tx k="post_foundTab" />
                </span>
              </div>

              {/* 写真アップロード枠風 */}
              <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card p-3 text-center">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Camera className="size-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-ink">写真をパシャリ</p>
                  <p className="text-[10px] text-muted-foreground">AIが色や特徴を自動入力！</p>
                </div>
              </div>

              {/* 場所選択＆送信ボタン風 */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1 text-[11px] font-bold text-ink bg-card px-2.5 py-1.5 rounded-lg border border-border">
                  <MapPin className="size-3 text-lost-strong" />
                  <span>2-A 教室</span>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-xs">
                  <Send className="size-3" />
                  <span><Tx k="post_submitFound" /></span>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: 掲示板・特定画面のミニチュアUI */}
          {step === 2 && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3 shadow-xs">
              {/* 落とし物カード見本 */}
              <div className="rounded-xl border border-sky/40 bg-card p-2.5 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-soft px-2 py-0.5 text-[10px] font-bold text-ink">
                    <HelpCircle className="size-3 text-primary" />
                    <span><Tx k="filter_whose" /></span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">体育館</span>
                </div>
                <p className="text-xs font-bold text-ink">🎧 白いワイヤレスイヤホン</p>
              </div>

              {/* コメント吹き出し見本 */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-start gap-1.5">
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-primary">生徒A</span>
                  <div className="rounded-xl rounded-tl-xs bg-card border border-border px-2.5 py-1 text-[11px] text-ink shadow-2xs">
                    💬 2階の自習室にあったやつかも！
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="rounded-full bg-found-soft px-1.5 py-0.5 text-[9px] font-bold text-found-strong">生徒B</span>
                  <div className="rounded-xl rounded-tl-xs bg-card border border-border px-2.5 py-1 text-[11px] text-ink shadow-2xs">
                    💬 3組の佐藤くんが探してたよ！
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: 筆跡AI登録体験 ミニUI */}
          {step === 3 && (
            <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-3">
              {/* 安心・メリットのメッセージ */}
              <div className="rounded-xl border border-sky/30 bg-sky-soft/60 p-2.5 text-[11px] text-ink space-y-1">
                <p className="font-bold text-ink">✨ 自分の筆跡を登録しておくと持ち主を特定しやすくなります</p>
                <p className="text-muted-foreground">忘れないうちに、いま登録しておこう！</p>
                <p className="text-[10px] text-muted-foreground/80">※後からいつでも再登録や追加ができます</p>
              </div>

              {done ? (
                <div className="rounded-xl border border-accent/40 bg-accent-soft/70 p-3 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1 text-xs font-bold text-accent">
                    <Sparkles className="size-3.5" />
                    <span><Tx k="hw_fortune" /></span>
                  </div>
                  <p className="text-xs font-bold text-ink"><Tx k={fortune ?? "hw_fortune1"} /></p>
                  <p className="text-[10px] text-found-strong font-bold flex items-center justify-center gap-1 mt-1">
                    <CheckCircle2 className="size-3" />
                    <span>登録完了！おみくじ結果が出たケロ！</span>
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-ink"><Tx k="hw_prompt" /></span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[10px] text-muted-foreground"
                      onClick={() => setPromptIdx((i) => (i + 1) % PROMPTS.length)}
                    >
                      <RefreshCw className="size-2.5 mr-1" />
                      <Tx k="hw_promptNext" />
                    </Button>
                  </div>
                  <p className="rounded-lg bg-card p-1.5 text-[11px] font-bold text-ink border border-border">
                    <Tx k={PROMPTS[promptIdx] ?? "hw_prompt1"} />
                  </p>

                  <div className="space-y-2">
                    <div className="rounded-xl overflow-hidden border border-border bg-card">
                      <DrawPad ref={padRef} onInk={setInk} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-muted-foreground"
                        onClick={() => { padRef.current?.clear(); setInk(false); }}
                      >
                        <Trash2 className="size-3 mr-1" />
                        <Tx k="match_clear" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={!ink}
                        onClick={handleRegister}
                        className="h-7 rounded-full px-3 text-xs font-bold"
                      >
                        <PenLine className="size-3 mr-1" />
                        <Tx k="hw_save" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ステップドット */}
          <div className="flex items-center justify-center gap-1.5 pt-1" aria-label={ts("wt_stepOf", { n: step + 1, total: STEPS.length })}>
            {STEPS.map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-1.5 bg-border")} />
            ))}
          </div>

          {/* ナビゲーションボタン */}
          <div className="flex items-center gap-2 pt-1">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                <Tx k="wt_back" />
              </Button>
            ) : (
              <Button variant="ghost" onClick={close}>
                <Tx k="wt_skip" />
              </Button>
            )}
            <span className="ml-auto text-xs text-muted-foreground">
              {step + 1} / {STEPS.length}
            </span>
            <Button className="rounded-full px-6 font-bold" onClick={() => (last ? close() : setStep(step + 1))}>
              <Tx k={last ? "wt_start" : "wt_next"} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}