import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2, PenLine, Search, Trash2, UserPlus } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { KaeruSays, PageTitle } from "@/components/okaeri/bits";
import { DrawPad, type DrawPadHandle } from "@/components/okaeri/DrawPad";
import { compareHandwriting, type HandwritingMatch } from "@/lib/ai.functions";
import { Tx, useApp } from "@/lib/app-state";
import { fileToDataUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/handwriting")({
  head: () => ({
    meta: [
      { title: "AI筆跡照合 — OKAERI" },
      { name: "description", content: "名前のない提出物や落とし物の字を、登録した筆跡とAIが比べて近い人を探します。" },
      { property: "og:title", content: "AI筆跡照合 — OKAERI" },
      { property: "og:description", content: "名前のない字を登録済みの筆跡とAIが比べ、近い人を似ている度合い付きで表示。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HandwritingPage,
});

function PhotoButton({ onPick }: { onPick: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={async (e) => { const f = e.target.files?.[0]; if (f) onPick(await fileToDataUrl(f, 900, 0.8)); e.target.value = ""; }} />
      <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-ink hover:bg-muted">
        <ImagePlus className="size-4" aria-hidden /> <Tx k="hw_upload" />
      </button>
    </>
  );
}

function HandwritingPage() {
  const { samples, addSample, removeSample, ts, settings } = useApp();
  const compare = useServerFn(compareHandwriting);

  const regPad = useRef<DrawPadHandle>(null);
  const [name, setName] = useState("");
  const [regPhoto, setRegPhoto] = useState<string>();
  const [regInk, setRegInk] = useState(false);

  const targetPad = useRef<DrawPadHandle>(null);
  const [targetPhoto, setTargetPhoto] = useState<string>();
  const [targetInk, setTargetInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<HandwritingMatch[] | null>(null);

  const register = () => {
    const img = regPhoto ?? regPad.current?.toDataUrl();
    if (!name.trim() || !img) {
      toast.error(ts("post_required"));
      return;
    }
    addSample(name.trim(), img);
    setName("");
    setRegPhoto(undefined);
    regPad.current?.clear();
    toast.success(ts("hw_saved"));
  };

  const run = async () => {
    const target = targetPhoto ?? targetPad.current?.toDataUrl();
    if (!target) {
      toast.error(ts("match_drawFirst"));
      return;
    }
    setBusy(true);
    setMatches(null);
    try {
      const res = await compare({ data: { target, samples: samples.slice(0, 8).map((s) => ({ id: s.id, image: s.image })), lang: settings.lang } });
      if (!res.matches.length) throw new Error(res.error ?? "empty");
      setMatches(res.matches);
    } catch {
      toast.error(ts("ai_error"));
    } finally {
      setBusy(false);
    }
  };

  const nameOf = (id: string) => samples.find((s) => s.id === id)?.name ?? "?";

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle k="hw_title" desc="hw_desc" icon={PenLine} />
      <KaeruSays k="say_fukurou" who="fukurou" className="mb-6" />

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card-soft p-5" aria-labelledby="target-h">
          <h2 id="target-h" className="mb-3 flex items-center gap-2 text-lg text-ink"><Search className="size-5 text-primary" aria-hidden /><Tx k="hw_target" /></h2>
          {targetPhoto ? (
            <div className="relative">
              <img src={targetPhoto} alt="" className="max-h-56 w-full rounded-xl bg-muted object-contain" />
              <button type="button" onClick={() => setTargetPhoto(undefined)} className="absolute right-2 top-2 rounded-full bg-card p-1.5 shadow-soft" aria-label={ts("match_clear")}><Trash2 className="size-4" /></button>
            </div>
          ) : (
            <>
              <PhotoButton onPick={setTargetPhoto} />
              <p className="my-2 text-xs text-muted-foreground"><Tx k="hw_or" /></p>
              <DrawPad ref={targetPad} onInk={setTargetInk} />
            </>
          )}
          <button
            type="button"
            onClick={run}
            disabled={busy || !samples.length || (!targetPhoto && !targetInk)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Search className="size-5" aria-hidden />}
            <Tx k={busy ? "match_running" : "hw_run"} />
          </button>
          {!samples.length && <p className="mt-2 text-center text-xs font-bold text-lost-strong"><Tx k="hw_need" /></p>}

          {matches && (
            <div className="mt-5" aria-live="polite">
              <h3 className="mb-2 text-base text-ink"><Tx k="hw_results" /></h3>
              <ol className="space-y-2">
                {matches.map((m, i) => (
                  <li key={m.id} className={cn("rounded-xl border p-3", i === 0 ? "border-primary bg-primary-soft" : "border-border bg-card")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-ink">{i + 1}. {nameOf(m.id)}</span>
                      <span className="font-display text-lg font-bold text-primary">{m.score}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="meter" aria-valuenow={m.score} aria-valuemin={0} aria-valuemax={100} aria-label={ts("match_similar")}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${m.score}%` }} />
                    </div>
                    {m.reason && <p className="mt-1.5 text-xs text-muted-foreground">{m.reason}</p>}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-muted-foreground"><Tx k="match_disclaimer" /></p>
            </div>
          )}
        </section>

        <section className="card-soft p-5" aria-labelledby="reg-h">
          <h2 id="reg-h" className="mb-1 flex items-center gap-2 text-lg text-ink"><UserPlus className="size-5 text-found-strong" aria-hidden /><Tx k="hw_regTitle" /></h2>
          <p className="mb-3 text-xs text-muted-foreground"><Tx k="hw_regDesc" /></p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder={ts("hw_namePh")} aria-label={ts("hw_namePh")} className="mb-3 w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-base outline-none focus:border-primary" />
          {regPhoto ? (
            <div className="relative">
              <img src={regPhoto} alt="" className="max-h-48 w-full rounded-xl bg-muted object-contain" />
              <button type="button" onClick={() => setRegPhoto(undefined)} className="absolute right-2 top-2 rounded-full bg-card p-1.5 shadow-soft" aria-label={ts("match_clear")}><Trash2 className="size-4" /></button>
            </div>
          ) : (
            <>
              <DrawPad ref={regPad} onInk={setRegInk} hint="あいうえお 1234" />
              <div className="mt-2"><PhotoButton onPick={setRegPhoto} /></div>
            </>
          )}
          <button type="button" onClick={register} disabled={!name.trim() || (!regPhoto && !regInk)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-found-strong px-5 py-2.5 font-bold text-primary-foreground hover:brightness-95 disabled:opacity-40">
            <UserPlus className="size-4" aria-hidden /> <Tx k="hw_save" />
          </button>

          <p className="mb-2 mt-5 text-sm font-bold text-ink"><Tx k="hw_count" vars={{ n: samples.length }} /></p>
          <ul className="grid grid-cols-2 gap-2">
            {samples.map((s) => (
              <li key={s.id} className="overflow-hidden rounded-xl border border-border bg-card">
                <img src={s.image} alt="" className="aspect-[64/26] w-full object-cover" />
                <div className="flex items-center justify-between gap-1 px-2 py-1">
                  <span className="truncate text-xs font-bold text-ink">{s.name}</span>
                  <button type="button" onClick={() => removeSample(s.id)} aria-label={`${ts("hw_delete")} ${s.name}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-3.5" /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
