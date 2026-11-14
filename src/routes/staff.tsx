import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ClipboardList, KeyRound, Lock, UserCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CATEGORY_ICON, PageTitle, StatusBadge } from "@/components/okaeri/bits";
import { Loc, Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS, SHELVES } from "@/lib/classrooms";
import type { Item, Person } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "職員室・保管棚 — OKAERI" },
      { name: "description", content: "先生用：保管場所の管理、確認質問の答え、返却完了の記録。" },
      { property: "og:title", content: "職員室・保管棚 — OKAERI" },
      { property: "og:description", content: "先生用の落とし物管理画面。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});

const who = (p?: { cls: string; name: string }) => (p ? `${p.cls} ${p.name}` : null);

function ReturnForm({ item, onDone }: { item: Item; onDone: () => void }) {
  const { markReturned, ts } = useApp();
  const [cls, setCls] = useState("");
  const [name, setName] = useState("");
  const give = (p: Person) => {
    markReturned(item.id, p);
    toast.success(ts("staff_returnedDone"));
    onDone();
  };
  return (
    <div className="mt-3 space-y-3 rounded-xl border border-primary bg-card p-3">
      <p className="text-sm font-bold text-ink"><Tx k="staff_pickReceiver" /></p>
      {(item.claimants ?? []).length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground"><Tx k="staff_claimants" /></p>
          <div className="flex flex-wrap gap-2">
            {item.claimants!.map((c) => (
              <button key={c.id} type="button" onClick={() => give(c)} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">
                <UserCheck className="size-4" aria-hidden /> {c.cls} {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!cls || !name.trim()) return;
          give({ id: `student:${cls}:${name.trim()}`, cls, name: name.trim(), role: "student" });
        }}
      >
        <p className="w-full text-xs text-muted-foreground"><Tx k="staff_manual" /></p>
        <select aria-label={ts("login_class")} value={cls} onChange={(e) => setCls(e.target.value)} className="rounded-xl border border-input bg-card px-3 py-2 text-sm">
          <option value="">{ts("login_class")}</option>
          {CLASSROOMS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input aria-label={ts("login_name")} value={name} onChange={(e) => setName(e.target.value)} placeholder={ts("login_namePh")} maxLength={20} className="min-w-32 flex-1 rounded-xl border border-input bg-card px-3 py-2 text-sm" />
        <button type="submit" disabled={!cls || !name.trim()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40"><Tx k="staff_confirm" /></button>
      </form>
    </div>
  );
}

function StaffRow({ item }: { item: Item }) {
  const { fmtDate, setShelf, ts } = useApp();
  const [open, setOpen] = useState(false);
  const Icon = CATEGORY_ICON[item.category];
  const returned = item.status === "returned";
  return (
    <li className="card-soft p-4">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted"><Icon className="size-6 text-ink" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <Link to="/items/$id" params={{ id: item.id }} className="text-lg font-bold text-ink hover:underline"><Loc v={item.title} /></Link>
          <div className="mt-0.5"><StatusBadge status={item.status} /></div>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-lg bg-muted p-2"><dt className="text-xs font-bold text-muted-foreground"><Tx k="staff_colDate" /></dt><dd className="font-bold text-ink">{fmtDate(item.date, { year: "numeric", month: "short", day: "numeric" })}</dd></div>
        <div className="rounded-lg bg-muted p-2"><dt className="text-xs font-bold text-muted-foreground"><Tx k="staff_colPlace" /></dt><dd className="font-bold text-ink"><Loc v={item.place} /></dd></div>
        <div className="col-span-2 rounded-lg bg-muted p-2">
          <dt className="text-xs font-bold text-muted-foreground"><label htmlFor={`shelf-${item.id}`}><Tx k="staff_colShelf" /></label></dt>
          <dd>
            <select id={`shelf-${item.id}`} value={item.shelf ?? ""} onChange={(e) => setShelf(item.id, e.target.value)} className={cn("mt-0.5 w-full rounded-lg border bg-card px-2 py-1 font-bold", item.shelf ? "border-input text-ink" : "border-lost text-lost")}>
              <option value="">{ts("staff_unset")}</option>
              {SHELVES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </dd>
        </div>
      </dl>
      <div className="mt-2 grid gap-1 text-sm text-ink sm:grid-cols-2">
        <p className="flex items-center gap-1.5"><UserRound className="size-4 text-muted-foreground" aria-hidden /><span className="font-bold"><Tx k="staff_finder" />:</span> {who(item.finder) ?? ts("staff_unknown")}</p>
        {returned && (
          <p className="flex items-center gap-1.5"><UserCheck className="size-4 text-muted-foreground" aria-hidden /><span className="font-bold"><Tx k="staff_receiver" />:</span> {who(item.returnedTo) ?? ts("staff_unknown")}{item.returnedOn && ` · ${fmtDate(item.returnedOn)}`}</p>
        )}
        {item.quiz && (
          <p className="flex items-start gap-1.5 sm:col-span-2"><KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span><span className="font-bold">Q.</span> {item.quiz} <span className="font-bold">→ A.</span> <span className="rounded bg-accent-soft px-1.5 font-bold">{item.quizAnswer ?? ts("quiz_noAnswer")}</span></span>
          </p>
        )}
      </div>
      {!returned && (
        open ? <ReturnForm item={item} onDone={() => setOpen(false)} /> : (
          <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-found-strong px-4 py-2 text-sm font-bold text-primary-foreground">
            <CheckCircle2 className="size-4" aria-hidden /> <Tx k="staff_return" />
            {(item.claimants?.length ?? 0) > 0 && <span className="rounded-full bg-card px-1.5 text-xs text-ink">{item.claimants!.length}</span>}
          </button>
        )
      )}
    </li>
  );
}

function StaffPage() {
  const { items, isTeacher, hydrated, ts } = useApp();
  const [tab, setTab] = useState<"open" | "done">("open");
  const [shelf, setShelfFilter] = useState("");
  if (!hydrated) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;
  if (!isTeacher) {
    return (
      <div className="py-16 text-center text-ink">
        <Lock className="mx-auto mb-2 size-8" aria-hidden />
        <p><Tx k="staff_teacherOnly" /></p>
      </div>
    );
  }
  const found = items.filter((i) => i.kind === "found");
  const list = found
    .filter((i) => (tab === "done" ? i.status === "returned" : i.status !== "returned"))
    .filter((i) => !shelf || i.shelf === shelf);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle k="staff_title" desc="staff_desc" icon={ClipboardList} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="tablist" className="inline-grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
          {(["open", "done"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={cn("rounded-xl px-4 py-2 text-sm font-bold", tab === t ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}>
              <Tx k={t === "open" ? "staff_open" : "staff_done"} /> ({found.filter((i) => (t === "done") === (i.status === "returned")).length})
            </button>
          ))}
        </div>
        <select aria-label={ts("staff_colShelf")} value={shelf} onChange={(e) => setShelfFilter(e.target.value)} className="rounded-xl border border-input bg-card px-3 py-2 text-sm font-bold">
          <option value="">{ts("staff_colShelf")}: {ts("filter_all")}</option>
          {SHELVES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <span className="text-sm text-muted-foreground"><Tx k="staff_count" vars={{ n: list.length }} /></span>
      </div>
      {list.length === 0 ? <p className="text-sm text-muted-foreground"><Tx k="staff_empty" /></p> : (
        <ul className="space-y-3">{list.map((i) => <StaffRow key={i.id} item={i} />)}</ul>
      )}
    </div>
  );
}
