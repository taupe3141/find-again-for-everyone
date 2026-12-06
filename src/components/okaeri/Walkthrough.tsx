import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Megaphone, PenLine, Users } from "lucide-react";
import kaeru from "@/assets/kaeru.png";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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

/** First-visit guide by Kaeru-sensei. 4 steps, skippable, reopenable from Settings. */
export function Walkthrough() {
  const navigate = useNavigate();
  const { hydrated, settings, updateSettings, ts } = useApp();
  const [step, setStep] = useState(0);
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
          {step === 0 && (
            <div className="space-y-3">
              <LangPicker compact />
              <SizePicker />
              <FuriganaToggle />
            </div>
          )}
          <div className="flex items-center justify-center gap-1.5" aria-label={ts("wt_stepOf", { n: step + 1, total: STEPS.length })}>
            {STEPS.map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-1.5 bg-border")} />
            ))}
          </div>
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
            <Button className="rounded-full px-6 font-bold" onClick={() => (last ? close() : setStep(step + 1))}>
              <Tx k={last ? "wt_start" : "wt_next"} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
