import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Check, HelpCircle, Loader2, Megaphone, PackageSearch, Shield, Sparkles, Star } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CATEGORY_ICON, Chip, KaeruSays, PageTitle } from "@/components/okaeri/bits";
import { Switch } from "@/components/ui/switch";
import { analyzePhoto } from "@/lib/ai.functions";
import { Tx, useApp } from "@/lib/app-state";
import type { TKey } from "@/lib/i18n/extra";
import { fileToDataUrl } from "@/lib/image";
import { CLASSROOMS } from "@/lib/classrooms";
import { CATEGORIES, PLACES, STORED_AT, type Category, type ItemKind, type LocText, type StoredAt } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/post")({
  validateSearch: (s: Record<string, unknown>): { kind?: ItemKind | undefined } => ({
    kind: s["kind"] === "lost" || s["kind"] === "found" ? s["kind"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "発信する — OKAERI" },
      { name: "description", content: "なくした時は捜索願、見つけた時は写真と場所を送信。写真からAIが特徴を自動入力。" },
      { property: "og:title", content: "発信する — OKAERI" },
      { property: "og:description", content: "捜索願を出す・見つけた物を届ける。写真からAIが自動入力。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostPage,
});

const OTHER = "__other";

function Label({ k, optional, required, htmlFor }: { k: TKey; optional?: boolean; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-center gap-2 text-sm font-bold text-ink">
      <Tx k={k} />
      {required && <span className="rounded-full bg-destructive px-2 py-0.5 text-[0.7rem] font-bold text-primary-foreground"><Tx k="post_requiredBadge" /></span>}
      {optional && <span className="text-xs font-normal text-muted-foreground"><Tx k="post_optional" /></span>}
    </label>
  );
}

function PostPage() {
  const { kind: initialKind } = Route.useSearch();
  const navigate = useNavigate();
  const { addItem, ts, settings, user } = useApp();
  const analyze = useServerFn(analyzePhoto);
  const fileRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<ItemKind>(initialKind ?? "found");
  const [photo, setPhoto] = useState<string>();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("other");
  const [place, setPlace] = useState<string>("");
  const [placeOther, setPlaceOther] = useState("");
  const [note, setNote] = useState("");
  const [whose, setWhose] = useState(false);
  const [valuable, setValuable] = useState(false);
  const [quiz, setQuiz] = useState("");
  const [quizAnswer, setQuizAnswer] = useState("");
  const [nameOnItem, setNameOnItem] = useState("");
  const [storedAt, setStoredAt] = useState<StoredAt>("staff");
  const [storedNote, setStoredNote] = useState("");
  const [ai, setAi] = useState<"idle" | "busy" | "done">("idle");
  const [tried, setTried] = useState(false);

  const lost = kind === "lost";
  const placeText = place === OTHER ? placeOther.trim() : place;
  const storeOk = lost || storedAt !== "other" || storedNote.trim();
  const valid = title.trim() && placeText && storeOk;

  const runAi = async (image: string) => {
    setAi("busy");
    try {
      const { result, error } = await analyze({ data: { image, lang: settings.lang } });
      if (error || !result) {
        toast.error(`AIエラー: ${error ?? "結果が空です"}`);
        setAi("idle");
        return;
      }
      setTitle(result.title);
      setCategory(result.category as Category);
      setNote(result.note);
      if (!lost) setValuable(result.valuable);
      setAi("done");
      toast.success(ts("ai_done"));
    } catch (e) {
      setAi("idle");
      toast.error(`通信エラー: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const url = await fileToDataUrl(f, 900, 0.75);
    setPhoto(url);
    setAi("idle");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    const placeLoc: LocText = place === OTHER ? { raw: placeOther.trim() } : CLASSROOMS.includes(place) ? { raw: place } : { k: place as (typeof PLACES)[number] };
    const id = addItem({
      kind,
      title: { raw: title.trim() },
      category,
      place: placeLoc,
      note: { raw: note.trim() || "—" },
      imageData: photo,
      whose: !lost && whose ? true : undefined,
      valuable: !lost && valuable ? true : undefined,
      quiz: !lost && valuable && quiz.trim() ? quiz.trim() : undefined,
      quizAnswer: !lost && valuable && quizAnswer.trim() ? quizAnswer.trim() : undefined,
      storedAt: lost ? undefined : storedAt,
      storedNote: !lost && storedAt === "other" ? storedNote.trim() : undefined,
      nameOnItem: !lost && !whose && nameOnItem.trim() ? nameOnItem.trim() : undefined,
    });
    toast.success(ts(lost ? "post_doneLost" : "post_doneFound"));
    navigate({ to: "/items/$id", params: { id } });
  };

  const inputCls = "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-base outline-none focus:border-primary";

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle k="post_title" desc="post_desc" />

      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(["lost", "found"] as const).map((k) => {
          const Icon = k === "lost" ? Megaphone : PackageSearch;
          const on = kind === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setKind(k)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-2.5 font-bold transition-colors",
                on ? (k === "lost" ? "bg-lost text-primary-foreground shadow-soft" : "bg-found-strong text-primary-foreground shadow-soft") : "text-muted-foreground hover:text-ink",
              )}
            >
              <Icon className="size-5" aria-hidden />
              <Tx k={k === "lost" ? "post_lostTab" : "post_foundTab"} />
            </button>
          );
        })}
      </div>

      <KaeruSays k={lost ? "say_inu" : "say_tsubame"} who={lost ? "inu" : "tsubame"} pose={lost ? "notebook" : "camera"} className="mt-4" />

      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        <div>
          <Label k="post_photo" optional={lost} />
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label={ts("post_photoHint")} />
          {photo ? (
            <div className="card-soft overflow-hidden">
              <img src={photo} alt="" className="max-h-72 w-full object-contain bg-muted" />
              <div className="flex flex-wrap gap-2 p-3">
                <button type="button" onClick={() => runAi(photo)} disabled={ai === "busy"} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
                  {ai === "busy" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : ai === "done" ? <Check className="size-4" aria-hidden /> : <Sparkles className="size-4 text-accent" aria-hidden />}
                  <Tx k={ai === "busy" ? "ai_filling" : ai === "done" ? "ai_done" : "ai_fill"} />
                </button>
                <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-border px-4 py-2.5 text-sm font-bold text-ink hover:bg-muted">
                  <Tx k="post_photoChange" />
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-input bg-card px-4 py-8 text-muted-foreground hover:border-primary hover:text-primary">
              <Camera className="size-9" aria-hidden />
              <span className="text-sm font-bold"><Tx k="post_photoHint" /></span>
              <span className="flex items-center gap-1 text-xs"><Sparkles className="size-3.5 text-accent" aria-hidden /><Tx k="kaeru_post" /></span>
            </button>
          )}
        </div>

        <div>
          <Label k="post_name" htmlFor="title" required />
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={40} placeholder={ts("post_namePh")} className={cn(inputCls, tried && !title.trim() && "border-destructive")} />
          {tried && !title.trim() && <p className="mt-1 text-xs font-bold text-destructive"><Tx k="post_required" /></p>}
        </div>

        <div>
          <Label k="post_cat" required />
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Chip key={c} active={category === c} icon={CATEGORY_ICON[c]} onClick={() => setCategory(c)}>
                <Tx k={`cat_${c}` as TKey} />
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <Label k={lost ? "post_placeLost" : "post_placeFound"} required />
          <p className="mb-1 text-xs font-bold text-muted-foreground"><Tx k="post_classrooms" /></p>
          <div className="mb-3 grid grid-cols-7 gap-1.5">
            {CLASSROOMS.map((c) => (
              <button key={c} type="button" aria-pressed={place === c} onClick={() => setPlace(c)}
                className={cn("rounded-lg border py-1.5 text-sm font-bold", place === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-ink hover:bg-muted")}>
                {c}
              </button>
            ))}
          </div>
          <p className="mb-1 text-xs font-bold text-muted-foreground"><Tx k="post_otherPlaces" /></p>
          <div className="flex flex-wrap gap-2">
            {PLACES.map((p) => (
              <Chip key={p} active={place === p} onClick={() => setPlace(p)}><Tx k={p} /></Chip>
            ))}
            <Chip active={place === OTHER} onClick={() => setPlace(OTHER)}><Tx k="post_placeOtherWrite" /></Chip>
          </div>
          {place === OTHER && (
            <input value={placeOther} onChange={(e) => setPlaceOther(e.target.value)} maxLength={40} aria-label={ts("post_placeOther")} className={cn(inputCls, "mt-2")} autoFocus />
          )}
          {tried && !placeText && <p className="mt-1 text-xs font-bold text-destructive"><Tx k="post_required" /></p>}
        </div>

        <div>
          <Label k="post_note" optional htmlFor="note" />
          <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={200} placeholder={ts(lost ? "post_notePhLost" : "post_notePhFound")} className={cn(inputCls, "resize-none")} />
        </div>

        {!lost && (
          <fieldset>
            <legend className="mb-1.5 flex items-center gap-2 text-sm font-bold text-ink"><Tx k="store_label" /><span className="rounded-full bg-destructive px-2 py-0.5 text-[0.7rem] font-bold text-primary-foreground"><Tx k="post_requiredBadge" /></span></legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {STORED_AT.map((s) => (
                <label key={s} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold", storedAt === s ? "border-primary bg-found-soft text-ink" : "border-border bg-card text-ink hover:bg-muted")}>
                  <input type="radio" name="stored-at" value={s} checked={storedAt === s} onChange={() => setStoredAt(s)} className="accent-[var(--primary)]" />
                  <Tx k={`store_${s}` as TKey} />
                  {(s === "staff" || s === "spot") && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-bold text-accent-foreground">
                      <Star className="size-3" aria-hidden /> <Tx k="store_recommend" />
                    </span>
                  )}
                </label>
              ))}
            </div>
            {storedAt === "other" && (
              <input value={storedNote} onChange={(e) => setStoredNote(e.target.value)} maxLength={40} aria-label={ts("store_other")} className={cn(inputCls, "mt-2", tried && !storedNote.trim() && "border-destructive")} />
            )}
            {tried && !storeOk && <p className="mt-1 text-xs font-bold text-destructive"><Tx k="post_required" /></p>}
          </fieldset>
        )}

        {!lost && (
          <div className="space-y-2">
            <label className="flex items-center justify-between gap-3 rounded-xl bg-sky-soft px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold text-ink"><HelpCircle className="size-5 shrink-0" aria-hidden /><Tx k="whose_ask" /></span>
              <Switch checked={whose} onCheckedChange={setWhose} />
            </label>
            {!whose && (
              <div>
                <Label k="post_nameOnItem" optional htmlFor="name-on-item" />
                <input id="name-on-item" value={nameOnItem} onChange={(e) => setNameOnItem(e.target.value)} maxLength={30} placeholder={ts("post_nameOnItemPh")} className={inputCls} />
                <p className="mt-1 text-xs text-muted-foreground"><Tx k="staff_onlyYou" /></p>
              </div>
            )}
            <label className="flex items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold text-ink"><Shield className="size-5 shrink-0" aria-hidden /><Tx k="filter_valuable" /></span>
              <Switch checked={valuable} onCheckedChange={setValuable} />
            </label>
            {valuable && (
              <div className="rounded-xl border border-accent bg-card p-3">
                <Label k="quiz_label" optional htmlFor="quiz" />
                <input id="quiz" value={quiz} onChange={(e) => setQuiz(e.target.value)} maxLength={60} placeholder={ts("quiz_ph")} className={inputCls} />
                <div className="mt-3"><Label k="quiz_answer" optional htmlFor="quiz-a" /></div>
                <input id="quiz-a" value={quizAnswer} onChange={(e) => setQuizAnswer(e.target.value)} maxLength={60} placeholder={ts("quiz_answerPh")} className={inputCls} />
                <p className="mt-1 text-xs text-muted-foreground"><Tx k="quiz_hidden" /></p>
              </div>
            )}
          </div>
        )}

        {!lost && user && (
          <p className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-xs text-ink"><Shield className="size-4 shrink-0" aria-hidden /><Tx k="finder_auto" vars={{ n: `${user.cls} ${user.name}` }} /></p>
        )}
        <button type="submit" className={cn("flex w-full flex-col items-center rounded-2xl px-5 py-3.5 font-bold text-primary-foreground shadow-soft transition hover:brightness-95", lost ? "bg-lost" : "bg-found-strong")}>
          <span className="text-lg"><Tx k={lost ? "post_submitLost" : "post_submitFound"} /></span>
          {lost && <span className="text-xs opacity-90"><Tx k="post_submitLostSub" /></span>}
        </button>
      </form>

    </div>
  );
}
