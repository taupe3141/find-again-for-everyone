import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2, PenLine, Search, Trash2, UserPlus, RefreshCw, Pencil, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { KaeruSays, PageTitle } from "@/components/okaeri/bits";
import { DrawPad, type DrawPadHandle } from "@/components/okaeri/DrawPad";
import { Button } from "@/components/ui/button";
import { compareHandwriting, type HandwritingMatch } from "@/lib/ai.functions";
import { Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS, SPECIAL_PLACES } from "@/lib/classrooms";
import type { TKey } from "@/lib/i18n/extra";
import { ownSamples, rankHandwriting } from "@/lib/handwriting";
import { fileToDataUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

const DESCRIPTION = "誰の字か調べたい筆跡と、登録された文字をAIが見比べて、持ち主の候補を探します。";
export const Route = createFileRoute("/handwriting")({
  head: () => ({ meta: [
    { title: "この筆跡、誰の？ — OKAERI" },
    { name: "description", content: DESCRIPTION },
    { property: "og:title", content: "この筆跡、誰の？ — OKAERI" },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HandwritingPage,
});
const PROMPTS: TKey[] = ["hw_prompt1", "hw_prompt2", "hw_prompt3", "hw_prompt4", "hw_prompt5"];
const FORTUNES: TKey[] = ["hw_fortune1", "hw_fortune2", "hw_fortune3"];

function PhotoButton({ onPick }: { onPick: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const { ts } = useApp();
  return <>
    <input ref={ref} type="file" accept="image/*" capture="environment" aria-label={ts("hw_upload")} className="sr-only" tabIndex={-1} onChange={async (e) => {
      const f = e.target.files?.[0];
      if (f) { try { onPick(await fileToDataUrl(f, 900, 0.8)); } catch { toast.error(ts("ai_error")); } }
      e.target.value = "";
    }} />
    <Button type="button" variant="outline" onClick={() => ref.current?.click()}><ImagePlus aria-hidden /><Tx k="hw_upload" /></Button>
  </>;
}
function HandwritingPage() {
  const { samples, addSample, removeSample, ts, settings, user } = useApp();
  const compare = useServerFn(compareHandwriting);
  const mine = user ? ownSamples(samples, user.id) : [];
  // Legacy samples without an owner cannot safely be attributed to a person.
  const eligible = samples.filter((s) => s.ownerId);
  const regPad = useRef<DrawPadHandle>(null);
  const regSection = useRef<HTMLElement>(null);
  const [regPhoto, setRegPhoto] = useState<string>();
  const [regInk, setRegInk] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [promptIndex, setPromptIndex] = useState(0);
  const [fortune, setFortune] = useState<TKey>();
  const targetPad = useRef<DrawPadHandle>(null);
  const [targetPhoto, setTargetPhoto] = useState<string>();
  const [targetInk, setTargetInk] = useState(false);
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<HandwritingMatch[] | null>(null);
  const prompt = PROMPTS[promptIndex] ?? "hw_prompt1";
  const register = () => {
    const image = regPhoto ?? regPad.current?.toDataUrl();
    if (!user || !image) { toast.error(ts("post_required")); return; }
    addSample(image, editing);
    setEditing(undefined); setRegPhoto(undefined); regPad.current?.clear(); setRegInk(false); setMatches(null);
    setFortune(FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? "hw_fortune1");
    toast.success(ts("hw_saved"));
  };
  const run = async () => {
    const target = targetPhoto ?? targetPad.current?.toDataUrl();
    if (!target || !eligible.length) { toast.error(ts("hw_need")); return; }
    setBusy(true); setMatches(null);
    try {
      const all: HandwritingMatch[] = [];
      // Every sample is included, in sequential batches matching the existing server limit.
      for (let offset = 0; offset < eligible.length; offset += 8) {
        const res = await compare({ data: { target, samples: eligible.slice(offset, offset + 8).map((s) => ({ id: s.id, image: s.image })), lang: settings.lang } });
        if (!res.matches.length) throw new Error(res.error ?? "empty");
        all.push(...res.matches);
      }
      setMatches(all);
    } catch { toast.error(ts("ai_error")); }
    finally { setBusy(false); }
  };
  const ranked = matches ? rankHandwriting(matches, eligible, place) : [];
  return <div className="mx-auto max-w-3xl">
    <PageTitle k="hw_title" desc="hw_desc" icon={PenLine} />
    <p className="mb-2 text-sm text-muted-foreground"><Tx k="hw_about" /></p>
    <p className="mb-4 text-sm text-ink"><Tx k="hw_use" /></p>
    <KaeruSays k="say_fukurou" who="fukurou" pose={busy || matches ? "magnifier" : undefined} className="mb-5" />
    <p className="mb-5 border-l-4 border-accent pl-3 text-sm font-bold text-ink"><Tx k="hw_disclaimer" /></p>
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-labelledby="target-h" className="min-w-0">
        <h2 id="target-h" className="mb-3 flex items-center gap-2 text-lg text-ink"><Search className="size-5 text-primary" aria-hidden /><Tx k="hw_target" /></h2>
        <fieldset disabled={busy}>
          {targetPhoto ? <div className="relative">
            <img src={targetPhoto} alt="" className="max-h-56 w-full rounded-lg bg-muted object-contain" />
            <Button type="button" variant="secondary" size="icon" onClick={() => { setTargetPhoto(undefined); setMatches(null); }} className="absolute right-2 top-2" aria-label={ts("match_clear")}><Trash2 /></Button>
          </div> : <>
            <PhotoButton onPick={(url) => { setTargetPhoto(url); setMatches(null); }} />
            <p className="my-2 text-xs text-muted-foreground"><Tx k="hw_or" /></p>
            <DrawPad ref={targetPad} onInk={(has) => { setTargetInk(has); setMatches(null); }} />
          </>}
          <label htmlFor="hw-place" className="mb-1 mt-4 block text-sm font-bold text-ink"><Tx k="hw_place" /></label>
          <select id="hw-place" value={place} onChange={(e) => setPlace(e.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-ink">
            <option value="">{ts("hw_placeUnknown")}</option>
            <optgroup label={ts("post_classrooms")}>{CLASSROOMS.map((r) => <option key={r} value={r}>{r}</option>)}</optgroup>
            <optgroup label={ts("post_otherPlaces")}>{SPECIAL_PLACES.map((r) => <option key={r} value={r}>{ts(r)}</option>)}</optgroup>
          </select>
        </fieldset>
        <p className="mt-2 text-xs text-muted-foreground"><Tx k="hw_placeHint" /></p>
        <Button type="button" onClick={run} disabled={busy || !eligible.length || (!targetPhoto && !targetInk)} className="mt-4 w-full whitespace-normal">
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}<Tx k={busy ? "match_running" : "hw_run"} />
        </Button>
        {!eligible.length && <p className="mt-2 text-xs font-bold text-lost-strong"><Tx k="hw_need" /></p>}
        {matches && <div className="mt-5" aria-live="polite">
          <h3 className="mb-2 text-base text-ink"><Tx k="hw_results" /></h3>
          <ol className="space-y-2">{ranked.map((m, i) => <li key={m.id} className={cn("rounded-lg border p-3", i === 0 ? "border-primary bg-primary-soft" : "border-border bg-card")}>
            <div className="flex items-center justify-between gap-2"><span className="min-w-0 break-words font-bold text-ink">{i + 1}. {m.cls} {m.name}</span><span className="shrink-0 font-bold text-primary">{m.score}%</span></div>
            <p className="mt-1 text-xs text-muted-foreground"><Tx k="match_similar" /></p>
            {m.sameClass && <p className="mt-1 text-xs font-bold text-found-strong"><Tx k="hw_classHint" /></p>}
            {m.reason && <p className="mt-1.5 text-xs text-muted-foreground">{m.reason}</p>}
          </li>)}</ol>
          <p className="mt-3 text-xs text-muted-foreground"><Tx k="hw_disclaimer" /></p>
        </div>}
      </section>
      <section ref={regSection} aria-labelledby="reg-h" className="min-w-0 border-t border-border pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
        <h2 id="reg-h" className="mb-1 flex items-center gap-2 text-lg text-ink"><UserPlus className="size-5 text-found-strong" aria-hidden /><Tx k="hw_regTitle" /></h2>
        <p className="mb-3 text-xs text-muted-foreground"><Tx k="hw_regDesc" /></p>
        <p className="mb-3 font-bold text-ink">{user?.cls} {user?.name}</p>
        <label htmlFor="hw-prompt" className="mb-1 block text-sm font-bold text-ink"><Tx k="hw_prompt" /></label>
        <div className="mb-2 flex items-center gap-2">
          <select id="hw-prompt" value={promptIndex} onChange={(e) => setPromptIndex(Number(e.target.value))} className="min-w-0 flex-1 rounded-lg border border-input bg-card px-2 py-2 text-sm text-ink">
            {PROMPTS.map((k, i) => <option key={k} value={i}>{ts(k)}</option>)}
          </select>
          <Button variant="outline" size="icon" type="button" title={ts("hw_promptNext")} aria-label={ts("hw_promptNext")} onClick={() => setPromptIndex((i) => (i + 1) % PROMPTS.length)}><RefreshCw /></Button>
        </div>
        <p className="mb-3 break-words text-sm font-bold text-ink"><Tx k={prompt} /></p>
        {regPhoto ? <div className="relative">
          <img src={regPhoto} alt="" className="max-h-48 w-full rounded-lg bg-muted object-contain" />
          <Button type="button" variant="secondary" size="icon" onClick={() => setRegPhoto(undefined)} className="absolute right-2 top-2" aria-label={ts("match_clear")}><Trash2 /></Button>
        </div> : <DrawPad ref={regPad} onInk={setRegInk} />}
        <div className="mt-2"><PhotoButton onPick={setRegPhoto} /></div>
        <Button type="button" onClick={register} disabled={!user || (!regPhoto && !regInk) || busy} className="mt-3 w-full whitespace-normal"><UserPlus aria-hidden /><Tx k={editing ? "hw_update" : "hw_save"} /></Button>
        {editing && <Button type="button" variant="ghost" className="mt-1 w-full" onClick={() => { setEditing(undefined); setRegPhoto(undefined); regPad.current?.clear(); setRegInk(false); }}><Tx k="hw_cancel" /></Button>}
        {fortune && <div className="mt-4" aria-live="polite">
          <KaeruSays k="hw_savedSmile" who="inu" pose="smile" />
          <h3 className="mt-3 flex items-center gap-2 text-sm font-bold text-ink"><Sparkles className="size-4 text-accent" aria-hidden /><Tx k="hw_fortune" /></h3>
          <p className="mt-1 text-sm text-ink"><Tx k={fortune} /></p>
          <p className="mt-1 text-xs text-muted-foreground"><Tx k="hw_fortuneNote" /></p>
        </div>}
        <p className="mb-2 mt-5 text-sm font-bold text-ink"><Tx k="hw_count" vars={{ n: mine.length }} /></p>
        <ul className="grid grid-cols-2 gap-2">{mine.map((s, i) => <li key={s.id} className="overflow-hidden rounded-lg border border-border bg-card">
          <img src={s.image} alt="" className="aspect-[64/26] w-full object-contain" />
          <div className="flex items-center justify-between gap-1 px-2 py-1">
            <span className="text-xs font-bold text-ink">{i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" disabled={busy} title={ts("hw_rewrite")} aria-label={`${ts("hw_rewrite")} ${i + 1}`} onClick={() => { setEditing(s.id); setRegPhoto(undefined); regPad.current?.clear(); setRegInk(false); setFortune(undefined); regSection.current?.scrollIntoView({ block: "start", behavior: "auto" }); }}><Pencil /></Button>
              <Button type="button" variant="ghost" size="sm" disabled={busy} title={ts("hw_delete")} aria-label={`${ts("hw_delete")} ${i + 1}`} onClick={() => { removeSample(s.id); setMatches(null); if (editing === s.id) { setEditing(undefined); setRegPhoto(undefined); } }}><Trash2 /></Button>
            </div>
          </div>
        </li>)}</ul>
      </section>
    </div>
    <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground"><Tx k="hw_privacy" /></p>
  </div>;
}
