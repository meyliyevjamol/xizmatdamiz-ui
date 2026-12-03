"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, Clock, Handshake, Lock, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createTask, deleteTask, toggleTask, updateTask } from "@/app/actions/tasks";
import { cn } from "@/lib/utils";
import { TASK_SUGGESTIONS, scopeOf, type ScopeT } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { DatePicker, formatPretty } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { Sheet } from "@/components/ui/sheet";
import { Avatar } from "./avatar";
import { ScopePicker } from "./scope-picker";

export type TaskRow = {
  id: string;
  title: string;
  note: string | null;
  dueDate: string | null;
  dueTime: string | null;
  side: "KUYOV" | "KELIN" | "UMUMIY";
  visibility: "PRIVATE" | "SIDE" | "SHARED";
  status: "TODO" | "DONE";
  assigneeId: string | null;
  assigneeName: string | null;
  editable: boolean;
  canToggle: boolean;
};
export type MemberOpt = { userId: string; name: string; relation: string | null; side: "KUYOV" | "KELIN" };

/** "Kelinning otasi", "Kuyov", … */
export function memberLabel(m: { relation: string | null; side: "KUYOV" | "KELIN"; name: string }) {
  if (!m.relation) return m.name.split(" ")[0];
  if (m.relation === "Kelin" || m.relation === "Kuyov") return m.relation;
  return `${m.side === "KELIN" ? "Kelinning" : "Kuyovning"} ${m.relation.toLowerCase()}`;
}

function todayIso() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}
function addDays(iso: string, d: number) {
  const t = new Date(`${iso}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
}

type Draft = { id: string | null; title: string; dueDate: string; dueTime: string; assigneeId: string; scope: ScopeT };

export function TasksBoard({
  weddingId,
  tasks: initial,
  members,
  meId,
  mySide,
  canEdit,
}: {
  weddingId: string;
  tasks: TaskRow[];
  members: MemberOpt[];
  meId: string;
  mySide: "KUYOV" | "KELIN";
  canEdit: boolean;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initial);
  const [mineOnly, setMineOnly] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [quick, setQuick] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, start] = useTransition();

  const today = todayIso();
  const week = addDays(today, 7);
  const list = tasks.filter((t) => (mineOnly ? t.assigneeId === meId : true));
  const todo = list.filter((t) => t.status === "TODO");
  const done = list.filter((t) => t.status === "DONE");

  const groups = (() => {
    const g: { id: string; title: string; tone?: string; rows: TaskRow[] }[] = [
      { id: "late", title: "Muddati o‘tgan", tone: "text-rose", rows: [] },
      { id: "today", title: "Bugun", tone: "text-gold-600", rows: [] },
      { id: "week", title: "Shu hafta", rows: [] },
      { id: "later", title: "Keyinroq", rows: [] },
      { id: "none", title: "Muddatsiz", rows: [] },
    ];
    for (const t of todo) {
      const d = t.dueDate;
      const key = !d ? "none" : d < today ? "late" : d === today ? "today" : d <= week ? "week" : "later";
      g.find((x) => x.id === key)!.rows.push(t);
    }
    for (const x of g) x.rows.sort((a, b) => `${a.dueDate ?? "9"}${a.dueTime ?? ""}`.localeCompare(`${b.dueDate ?? "9"}${b.dueTime ?? ""}`));
    return g.filter((x) => x.rows.length);
  })();

  const toggle = (t: TaskRow) => {
    if (!t.canToggle) return;
    const next = t.status === "DONE" ? "TODO" : "DONE";
    setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
    start(async () => {
      await toggleTask(t.id, next === "DONE");
      if (next === "DONE") toast.success("Bajarildi 🎉");
    });
  };

  const create = async (d: Draft) => {
    const r = await createTask(weddingId, { title: d.title, dueDate: d.dueDate, dueTime: d.dueTime, assigneeId: d.assigneeId, scope: d.scope });
    if (!r || "error" in r) return void toast.error(r?.error ?? "Xatolik");
    const a = members.find((m) => m.userId === (d.scope === "PRIVATE" ? meId : d.assigneeId));
    setTasks((p) => [
      ...p,
      {
        id: r.id,
        title: d.title,
        note: null,
        dueDate: d.dueDate || null,
        dueTime: d.dueTime || null,
        side: d.scope === "SHARED" ? "UMUMIY" : mySide,
        visibility: d.scope,
        status: "TODO",
        assigneeId: a?.userId ?? null,
        assigneeName: a?.name ?? null,
        editable: true,
        canToggle: true,
      },
    ]);
    toast.success(
      d.assigneeId && d.assigneeId !== meId && d.scope !== "PRIVATE"
        ? r.notified
          ? "Topshirildi — Telegram’ga xabar ketdi"
          : "Topshirildi (Telegram ulanmagan)"
        : "Qo‘shildi",
    );
    router.refresh();
  };

  const quickAdd = () => {
    const title = quick.trim();
    if (!title) return;
    setQuick("");
    start(() => create({ id: null, title, dueDate: "", dueTime: "", assigneeId: meId, scope: "SIDE" }));
  };

  const saveDraft = () => {
    if (!draft || !draft.title.trim()) return;
    const d = draft;
    start(async () => {
      if (!d.id) {
        await create(d);
        setQuick("");
      } else {
        await updateTask(d.id, { title: d.title, dueDate: d.dueDate, dueTime: d.dueTime, assigneeId: d.assigneeId || null, scope: d.scope });
        setTasks((all) =>
          all.map((x) =>
            x.id === d.id
              ? { ...x, title: d.title, dueDate: d.dueDate || null, dueTime: d.dueTime || null, assigneeId: d.assigneeId || null, assigneeName: members.find((m) => m.userId === d.assigneeId)?.name ?? null, visibility: d.scope }
              : x,
          ),
        );
        toast.success("Saqlandi");
      }
      setDraft(null);
    });
  };

  const existing = new Set(tasks.map((t) => t.title.toLowerCase()));
  const suggestions = TASK_SUGGESTIONS.filter((s) => !existing.has(s.title.toLowerCase())).slice(0, 8);
  const mineCount = tasks.filter((t) => t.assigneeId === meId && t.status === "TODO").length;
  const openTask = (t: TaskRow) => {
    if (!t.editable) return;
    setDraft({ id: t.id, title: t.title, dueDate: t.dueDate ?? "", dueTime: t.dueTime ?? "", assigneeId: t.assigneeId ?? "", scope: scopeOf(t) });
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-5">
        {canEdit && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 pl-4 shadow-soft focus-within:border-brand focus-within:shadow-ring">
              <input
                value={quick}
                onChange={(e) => setQuick(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && quickAdd()}
                placeholder="Yangi vazifa yozing…"
                className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-faint"
              />
              <button
                onClick={() => setDraft({ id: null, title: quick, dueDate: "", dueTime: "", assigneeId: meId, scope: "SIDE" })}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-line-2"
                aria-label="Batafsil"
                title="Kimga, qachon — batafsil"
              >
                <SlidersHorizontal className="size-5" />
              </button>
              <button onClick={quickAdd} disabled={!quick.trim() || pending} className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-white disabled:opacity-40" aria-label="Qo‘shish">
                <Plus className="size-6" />
              </button>
            </div>
            {suggestions.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {suggestions.map((s) => (
                  <button key={s.title} onClick={() => setQuick(s.title)} className="h-9 shrink-0 rounded-full bg-surface px-3.5 text-[13px] font-semibold text-ink-2 ring-1 ring-line">
                    + {s.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-line-2 p-1">
          {(
            [
              [false, `Hammasi (${tasks.filter((t) => t.status === "TODO").length})`],
              [true, `Menga (${mineCount})`],
            ] as const
          ).map(([v, l]) => (
            <button key={String(v)} onClick={() => setMineOnly(v)} className={cn("h-10 rounded-lg text-[14px] font-bold transition", mineOnly === v ? "bg-surface shadow-soft" : "text-muted")}>
              {l}
            </button>
          ))}
        </div>

        {groups.map((g) => (
          <section key={g.id}>
            <h3 className={cn("mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-faint", g.tone)}>{g.title}</h3>
            <Card className="divide-y divide-line-2 overflow-hidden">
              {g.rows.map((t) => (
                <Item key={t.id} t={t} meId={meId} today={today} onToggle={() => toggle(t)} onOpen={() => openTask(t)} />
              ))}
            </Card>
          </section>
        ))}

        {!groups.length && (
          <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="font-script text-[44px] leading-none text-gold">Ajoyib!</span>
            <p className="text-[15px] text-muted">{mineOnly ? "Sizga ochiq vazifa yo‘q." : "Ochiq vazifa yo‘q."}</p>
          </Card>
        )}

        {done.length > 0 && (
          <section>
            <button onClick={() => setShowDone(!showDone)} className="mb-2 flex items-center gap-2 px-1 text-[13px] font-bold uppercase tracking-wider text-faint">
              <ChevronDown className={cn("size-4 transition", !showDone && "-rotate-90")} /> Bajarilganlar ({done.length})
            </button>
            {showDone && (
              <Card className="divide-y divide-line-2 overflow-hidden">
                {done.map((t) => (
                  <Item key={t.id} t={t} meId={meId} today={today} onToggle={() => toggle(t)} onOpen={() => openTask(t)} />
                ))}
              </Card>
            )}
          </section>
        )}
      </div>

      <div className="hidden lg:block">
        <Card className="sticky top-24 p-5">
          <div className="text-[14px] font-bold">Kim nima qilyapti</div>
          <ul className="mt-3 flex flex-col gap-3">
            {members.map((m) => {
              const open = tasks.filter((t) => t.assigneeId === m.userId && t.status === "TODO").length;
              const closed = tasks.filter((t) => t.assigneeId === m.userId && t.status === "DONE").length;
              const pct = open + closed ? Math.round((closed / (open + closed)) * 100) : 0;
              return (
                <li key={m.userId} className="flex items-center gap-2.5">
                  <Avatar name={m.name} tone={m.side === "KELIN" ? "rose" : "brand"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate font-semibold">{m.userId === meId ? "Siz" : memberLabel(m)}</span>
                      <span className="shrink-0 text-[12px] text-muted tnum">{closed}/{open + closed}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-line-2">
                      <div className={cn("h-full rounded-full", m.side === "KELIN" ? "bg-rose" : "bg-brand")} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Vazifa" : "Yangi vazifa"}
        footer={
          <div className="flex gap-2">
            {draft?.id && (
              <Button
                variant="secondary"
                size="lg"
                className="px-4 text-rose"
                aria-label="O‘chirish"
                onClick={() => {
                  if (!draft.id || !confirm("Vazifa o‘chirilsinmi?")) return;
                  const id = draft.id;
                  setTasks((p) => p.filter((x) => x.id !== id));
                  setDraft(null);
                  start(() => deleteTask(id));
                }}
              >
                <Trash2 />
              </Button>
            )}
            <Button size="lg" className="flex-1" onClick={saveDraft} disabled={pending || !draft?.title.trim()}>
              <Check /> Saqlash
            </Button>
          </div>
        }
      >
        {draft && (
          <div className="flex flex-col gap-4 pb-2">
            <Field label="Nima qilish kerak?">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="h-12 text-[16px]" />
            </Field>
            <Field label="Kim bajaradi?">
              <Select value={draft.assigneeId} onChange={(e) => setDraft({ ...draft, assigneeId: e.target.value })} disabled={draft.scope === "PRIVATE"} className="h-12 text-[15px]">
                <option value="">Hech kim</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.userId === meId ? "Men" : `${memberLabel(m)} — ${m.name}`}</option>
                ))}
              </Select>
            </Field>
            <Field label="Qachongacha?">
              <DatePicker value={draft.dueDate} onChange={(v) => setDraft({ ...draft, dueDate: v })} placeholder="Sanani tanlang" inline />
            </Field>
            <Field label="Soat nechada? (ixtiyoriy)">
              <TimePicker value={draft.dueTime} onChange={(v) => setDraft({ ...draft, dueTime: v })} placeholder="Vaqtni tanlang" inline />
            </Field>
            <div>
              <div className="mb-1.5 text-[13px] font-semibold text-ink-2">Kim ko‘radi?</div>
              <ScopePicker value={draft.scope} onChange={(v) => setDraft({ ...draft, scope: v })} size="md" />
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Item({ t, meId, today, onToggle, onOpen }: { t: TaskRow; meId: string; today: string; onToggle: () => void; onOpen: () => void }) {
  const done = t.status === "DONE";
  const late = !done && t.dueDate && t.dueDate < today;
  const scope = scopeOf(t);
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <button
        onClick={onToggle}
        disabled={!t.canToggle}
        className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2 transition disabled:opacity-40", done ? "border-ok bg-ok text-white" : "border-line active:bg-ok-50")}
        aria-label="Bajarildi"
      >
        {done && <Check className="size-4" strokeWidth={3} />}
      </button>
      <button onClick={onOpen} className="min-w-0 flex-1 py-0.5 text-left">
        <span className={cn("block text-[15px] font-medium leading-snug", done && "text-muted line-through decoration-faint")}>{t.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted">
          {t.dueDate && (
            <span className={cn("inline-flex items-center gap-1 font-semibold", late && "text-rose")}>
              <CalendarDays className="size-3.5" />
              {t.dueDate === today ? "Bugun" : formatPretty(t.dueDate, false)}
              {t.dueTime && (
                <>
                  <Clock className="ml-1 size-3.5" /> {t.dueTime}
                </>
              )}
            </span>
          )}
          {scope === "PRIVATE" && <span className="inline-flex items-center gap-1 text-gold-600"><Lock className="size-3.5" /> Shaxsiy</span>}
          {scope === "SHARED" && <span className="inline-flex items-center gap-1 text-ok"><Handshake className="size-3.5" /> Umumiy</span>}
        </span>
      </button>
      {t.assigneeName && (
        <span className="flex w-12 shrink-0 flex-col items-center gap-0.5">
          <Avatar name={t.assigneeName} size="md" />
          <span className="max-w-full truncate text-[10.5px] font-semibold text-muted">{t.assigneeId === meId ? "Siz" : t.assigneeName.split(" ")[0]}</span>
        </span>
      )}
    </div>
  );
}
