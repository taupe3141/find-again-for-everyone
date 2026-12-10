import { useState, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  Megaphone,
  PenLine,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import kaeru from "@/assets/kaeru.png";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Rt, Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";
import { FuriganaToggle, LangPicker, SizePicker } from "./DisplayControls";
import { DrawPad, type DrawPadHandle } from "./DrawPad";

const STEPS: { t: TKey; b: TKey; icon?: typeof Megaphone }[] = [
  { t: "wt_1t", b: "wt_1b" },
  { t: "wt_2t", b: "wt_2b", icon: Megaphone },
  { t: "wt_3t", b: "wt_3b", icon: Users },
  { t: "wt_4t", b: "wt_4b", icon: PenLine },
];

const PROMPTS: TKey[] = ["hw_prompt1", "hw_prompt2", "hw_prompt3", "hw_prompt4", "hw_prompt5"];
const FORTUNES: TKey[] = ["hw_fortune1", "hw_fortune2", "hw_fortune3"];

/** First-visit guide by Kaeru-sensei. 4 steps, skippable, reopenable from Settings. */
export function Walkthrough() {
  const navigate = useNavigate();
  const app = useApp();
  const { hydrated, settings, updateSettings, ts, user, addSample } = app;
  const [step, setStep] = useState(0);

  // Step 4 handwriting state
  const drawPadRef = useRef<DrawPadHandle>(null);
  const [hasInk, setHasInk] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const [registered, setRegistered] = useState(false);
  const [fortune, setFortune] = useState<TKey>();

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
    const image = drawPadRef.current?.toDataUrl();
    if (!image) return;
    if (user && addSample) {
      addSample(image);
    }
    setRegistered(true);
    const picked = FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? "hw_fortune1";
    setFortune(picked);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border-0 p-0 sm:max-w-md">
        <div className="flex items-end gap-3 rounded-t-3xl bg-found-soft px-5 pt-5">
          <span className="flex size-24 shrink-0 items-end justify-center translate-y-2">
            <img src={kaeru} alt="" className="h-auto max-h-full w-auto max-w-full object-contain" />
          </span>
          <div className="min-w-0 pb-4">
            <DialogTitle className="flex items-center gap-2 text-xl text-ink">
              {Icon && <Icon className="size-5 text-primary" aria-hidden />}
              <Tx k={s.t} />
            </DialogTitle>
          </div>
        </div>

        <div className="space-y-4 px-5 pb-5 pt-4">
          <DialogDescription className="text-sm text-ink">
            <Tx k={s.b} />
          </DialogDescription>

          {/* Step 1: Language & Display controls */}
          {step === 0 && (
            <div className="space-y-3">
              <LangPicker compact />
              <SizePicker />
              <FuriganaToggle />
            </div>
          )}

          {/* Step 4: Handwriting registration & guidance */}
          {step === 3 && (
            <div className="space-y-3 pt-1">
              {/* Guidance card with the suggested text */}
              <div className="rounded-2xl border border-sky/30 bg-sky-soft/60 p-3.5 space-y-2 text-xs text-ink">
                <div className="flex items-start gap-2">
                  <span className="shrink-0 text-base" aria-hidden>💡</span>
                  <p className="font-bold leading-relaxed">
                    <Rt text="{自分|じぶん}の{筆跡|ひっせき}を{登録|とうろく}しておくと、{名前|なまえ}のないプリントやテストが{届|とど}いたときにAIが{持|も}ち{主|ぬし}の{候補|こうほ}として{見|み}つけてくれます！" />
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="shrink-0 text-base" aria-hidden>⚡</span>
                  <p className="font-bold text-primary leading-relaxed">
                    <Rt text="{忘|わす}れないうちに、いま{登録|とうろく}しておこう！" />
                  </p>
                </div>
                <p className="pl-6 text-[11px] text-muted-foreground leading-normal">
                  <Rt text="※{後日|ごじつ}いつでも{筆跡画面|ひっせきがめん}や{設定|せってい}から{登録|とうろく}し{直|なお}したり、{追加|ついか}したりできます（スキップしてもOK）" />
                </p>
              </div>

              {/* Drawing area or registered fortune card */}
              {registered ? (
                <div className="space-y-3 rounded-2xl border border-found/40 bg-found-soft p-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-found-strong font-bold">
                    <CheckCircle2 className="size-5" />
                    <span><Tx k="hw_saved" /></span>
                  </div>
                  {fortune && (
                    <div className="rounded-xl bg-card p-3 shadow-xs border border-border/60">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-accent mb-1">
                        <Sparkles className="size-3.5" />
                        <span><Tx k="hw_fortune" /></span>
                      </div>
                      <p className="text-sm font-bold text-ink"><Tx k={fortune} /></p>
                      <p className="mt-1 text-[10px] text-muted-foreground"><Tx k="hw_fortuneNote" /></p>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRegistered(false);
                      setHasInk(false);
                    }}
                    className="rounded-full"
                  >
                    <RotateCcw className="size-3.5 mr-1" />
                    <Tx k="hw_rewrite" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink"><Tx k="hw_prompt" /></span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground hover:text-ink gap-1 px-2"
                      onClick={() => setPromptIndex((i) => (i + 1) % PROMPTS.length)}
                    >
                      <RefreshCw className="size-3" />
                      <Tx k="hw_promptNext" />
                    </Button>
                  </div>
                  <div className="rounded-lg bg-card border border-border px-3 py-1.5 text-xs font-bold text-ink">
                    <Tx k={PROMPTS[promptIndex] ?? "hw_prompt1"} />
                  </div>
                  <DrawPad ref={drawPadRef} onInk={setHasInk} />
                  <Button
                    type="button"
                    disabled={!hasInk}
                    onClick={handleRegister}
                    className="w-full rounded-full font-bold gap-1.5"
                  >
                    <PenLine className="size-4" />
                    <Tx k="hw_save" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step dots */}
          <div
            className="flex items-center justify-center gap-1.5"
            aria-label={ts("wt_stepOf", { n: step + 1, total: STEPS.length })}
          >
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === step ? "w-6 bg-primary" : "w-1.5 bg-border",
                )}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center gap-2">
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
            <Button
              className="rounded-full px-6 font-bold"
              onClick={() => (last ? close() : setStep(step + 1))}
            >
              <Tx k={last ? "wt_start" : "wt_next"} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}