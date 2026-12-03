"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, Clock, Handshake, Lock, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createTask, deleteTask, toggleTask, updateTask } from "@/app/actions/tasks";
import { cn } from "@/lib/utils";
import { TASK_SUGGESTIONS, scopeOf, type ScopeT } from "@/lib/wedding-data";
import { Card, Empty } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Segmented, Select } from "@/components/ui/field";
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
type AvatarTone = "brand" | "rose" | "neutral";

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
      { id: "today", title: "Bugun", tone: "text-warn", rows: [] },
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
      if (next === "DONE") toast.success("Bajarildi");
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

  // avatar colour follows the assignee's side: kuyov = brand, kelin = rose
  const toneOf = (userId: string | null): AvatarTone => {
    const side = members.find((m) => m.userId === userId)?.side;
    return side === "KELIN" ? "rose" : side === "KUYOV" ? "brand" : "neutral";
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        {canEdit && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1.5 pl-4 transition hover:border-faint focus-within:border-brand focus-within:shadow-ring">
              <input
                value={quick}
                onChange={(e) => setQuick(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && quickAdd()}
                placeholder="Yangi vazifa yozing…"
                aria-label="Yangi vazifa"
                className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setDraft({ id: null, title: quick, dueDate: "", dueTime: "", assigneeId: meId, scope: "SIDE" })}
                className="size-11 shrink-0 text-muted [&_svg]:size-5"
                aria-label="Batafsil"
                title="Kimga, qachon — batafsil"
              >
                <SlidersHorizontal />
              </Button>
              <Button type="button" size="icon" onClick={quickAdd} disabled={!quick.trim() || pending} className="size-11 shrink-0 [&_svg]:size-5" aria-label="Qo‘shish">
                <Plus />
              </Button>
            </div>
            {suggestions.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
                {suggestions.map((s) => (
                  <button
                    key={s.title}
                    onClick={() => setQuick(s.title)}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-faint sm:h-9"
                  >
                    <Plus className="size-3.5 shrink-0 text-muted" />
                    {s.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <Segmented
          value={mineOnly ? "mine" : "all"}
          onChange={(v) => setMineOnly(v === "mine")}
          options={[
            { id: "all", label: `Hammasi (${tasks.filter((t) => t.status === "TODO").length})` },
            { id: "mine", label: `Menga (${mineCount})` },
          ]}
          className="sm:max-w-sm"
        />

        {groups.map((g) => (
          <section key={g.id}>
            <h3 className={cn("mb-2 px-1 text-[13px] font-medium text-muted", g.tone)}>
              {g.title} <span className="ml-1 font-normal text-faint tnum">{g.rows.length}</span>
            </h3>
            <Card className="divide-y divide-line-2 overflow-hidden">
              {g.rows.map((t) => (
                <Item key={t.id} t={t} meId={meId} today={today} tone={toneOf(t.assigneeId)} onToggle={() => toggle(t)} onOpen={() => openTask(t)} />
              ))}
            </Card>
          </section>
        ))}

        {!groups.length && <Empty title="Ajoyib!">{mineOnly ? "Sizga ochiq vazifa yo‘q." : "Ochiq vazifa yo‘q."}</Empty>}

        {done.length > 0 && (
          <section>
            <button
              onClick={() => setShowDone(!showDone)}
              aria-expanded={showDone}
              className="-ml-1.5 mb-1 inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
            >
              <ChevronDown className={cn("size-4 transition-transform", !showDone && "-rotate-90")} /> Bajarilganlar ({done.length})
            </button>
            {showDone && (
              <Card className="divide-y divide-line-2 overflow-hidden">
                {done.map((t) => (
                  <Item key={t.id} t={t} meId={meId} today={today} tone={toneOf(t.assigneeId)} onToggle={() => toggle(t)} onOpen={() => openTask(t)} />
                ))}
              </Card>
            )}
          </section>
        )}
      </div>

      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <Card className="p-5">
          <h3 className="text-base font-semibold tracking-tight">Kim nima qilyapti</h3>
          <ul className="mt-4 flex flex-col gap-4">
            {members.map((m) => {
              const open = tasks.filter((t) => t.assigneeId === m.userId && t.status === "TODO").length;
              const closed = tasks.filter((t) => t.assigneeId === m.userId && t.status === "DONE").length;
              const pct = open + closed ? Math.round((closed / (open + closed)) * 100) : 0;
              return (
                <li key={m.userId} className="flex items-center gap-3">
                  <Avatar name={m.name} tone={m.side === "KELIN" ? "rose" : "brand"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{m.userId === meId ? "Siz" : memberLabel(m)}</span>
                      <span className="shrink-0 text-[13px] text-muted tnum">{closed}/{open + closed}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-2">
                      <div className={cn("h-full rounded-full", m.side === "KELIN" ? "bg-rose" : "bg-brand")} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </aside>

      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Vazifa" : "Yangi vazifa"}
        footer={
          <div className="flex gap-2">
            {draft?.id && (
              <Button
                variant="danger"
                size="lg"
                className="px-4"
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
          <div className="flex flex-col gap-5 pb-2">
            <Field label="Nima qilish kerak?">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Kim bajaradi?">
              <Select value={draft.assigneeId} onChange={(e) => setDraft({ ...draft, assigneeId: e.target.value })} disabled={draft.scope === "PRIVATE"}>
                <option value="">Hech kim</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.userId === meId ? "Men" : `${memberLabel(m)} — ${m.name}`}</option>
                ))}
              </Select>
            </Field>
            <Group label="Qachongacha?">
              <DatePicker value={draft.dueDate} onChange={(v) => setDraft({ ...draft, dueDate: v })} placeholder="Sanani tanlang" inline />
            </Group>
            <Group label="Soat nechada? (ixtiyoriy)">
              <TimePicker value={draft.dueTime} onChange={(v) => setDraft({ ...draft, dueTime: v })} placeholder="Vaqtni tanlang" inline />
            </Group>
            <Group label="Kim ko‘radi?">
              <ScopePicker value={draft.scope} onChange={(v) => setDraft({ ...draft, scope: v })} size="md" />
            </Group>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/** A labelled block for controls that are not a single input (so no <label> wrapper). */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium text-ink-2">{label}</div>
      {children}
    </div>
  );
}

function Item({ t, meId, today, tone, onToggle, onOpen }: { t: TaskRow; meId: string; today: string; tone: AvatarTone; onToggle: () => void; onOpen: () => void }) {
  const done = t.status === "DONE";
  const late = !done && t.dueDate && t.dueDate < today;
  const dueToday = !done && t.dueDate === today;
  const scope = scopeOf(t);
  return (
    <div className="flex items-center gap-1 py-1.5 pl-2 pr-4 sm:pr-5">
      <button onClick={onToggle} disabled={!t.canToggle} className="group grid size-10 shrink-0 place-items-center rounded-full disabled:opacity-40" aria-label="Bajarildi" aria-pressed={done}>
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full border-2 transition-colors",
            done ? "border-ok bg-ok text-white" : "border-line group-hover:border-faint group-active:bg-ok-50",
          )}
        >
          {done && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </button>
      <button onClick={onOpen} className="min-w-0 flex-1 py-2 text-left">
        <span className={cn("block text-[15px] font-medium leading-snug", done && "text-muted line-through decoration-faint")}>{t.title}</span>
        {(t.dueDate || scope !== "SIDE") && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted">
            {t.dueDate && (
              <span className={cn("inline-flex items-center gap-1 tnum", late ? "font-medium text-rose" : dueToday && "font-medium text-warn")}>
                <CalendarDays className="size-3.5" />
                {t.dueDate === today ? "Bugun" : formatPretty(t.dueDate, false)}
                {t.dueTime && (
                  <>
                    <Clock className="ml-1 size-3.5" /> {t.dueTime}
                  </>
                )}
              </span>
            )}
            {scope === "PRIVATE" && <span className="inline-flex items-center gap-1"><Lock className="size-3.5" /> Shaxsiy</span>}
            {scope === "SHARED" && <span className="inline-flex items-center gap-1"><Handshake className="size-3.5" /> Umumiy</span>}
          </span>
        )}
      </button>
      {t.assigneeName && (
        <span className="ml-2 flex w-12 shrink-0 flex-col items-center gap-0.5 sm:w-auto sm:max-w-40 sm:flex-row-reverse sm:gap-2">
          <Avatar name={t.assigneeName} size="sm" tone={tone} />
          <span className="max-w-full min-w-0 truncate text-xs text-muted sm:text-[13px]">{t.assigneeId === meId ? "Siz" : t.assigneeName.split(" ")[0]}</span>
        </span>
      )}
    </div>
  );
}
