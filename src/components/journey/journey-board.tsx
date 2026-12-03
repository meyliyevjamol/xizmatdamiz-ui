"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ExternalLink, ListPlus, PartyPopper, Search } from "lucide-react";
import { toast } from "sonner";
import { journeyItemToTask, setStage, toggleJourneyItem } from "@/app/actions/journey";
import { cn } from "@/lib/utils";
import { JOURNEY, stageIndex, type JourneyItem } from "@/lib/journey";
import { vendorCategory } from "@/lib/wedding-data";
import { Badge, Card } from "@/components/ui/card";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";

type Side = "KUYOV" | "KELIN";
const SIDE_TXT = { KUYOV: "Kuyov tomoni", KELIN: "Kelin tomoni", UMUMIY: "Ikkala tomon" } as const;

export function JourneyBoard({
  weddingId,
  stage: initialStage,
  done: initialDone,
  region,
  mySide,
  canEdit,
  isNew,
}: {
  weddingId: string;
  stage: string;
  done: string[];
  region: string | null;
  mySide: Side;
  canEdit: boolean;
  isNew: boolean;
}) {
  const router = useRouter();
  const [stage, setStageState] = useState(initialStage);
  const [view, setView] = useState(initialStage);
  const [done, setDone] = useState(new Set(initialDone));
  const [, start] = useTransition();
  const base = `/kabinet/${weddingId}`;
  const s = JOURNEY.find((x) => x.id === view) ?? JOURNEY[3];
  const curIdx = stageIndex(stage);
  const viewIdx = stageIndex(view);
  const doneCount = s.items.filter((i) => done.has(i.id)).length;
  const allDone = doneCount === s.items.length;

  // own side + shared first, other side's items after
  const items = [...s.items].sort((a, b) => Number(a.side !== "UMUMIY" && a.side !== mySide) - Number(b.side !== "UMUMIY" && b.side !== mySide));

  const toggle = (id: string) => {
    if (!canEdit) return;
    const now = !done.has(id);
    setDone((d) => {
      const n = new Set(d);
      if (now) n.add(id);
      else n.delete(id);
      return n;
    });
    start(() => toggleJourneyItem(weddingId, id, now));
  };

  const goStage = (id: string) => {
    setStageState(id);
    setView(id);
    if (stageIndex(id) > curIdx) {
      setDone((d) => new Set([...d, ...JOURNEY.slice(0, stageIndex(id)).flatMap((x) => x.items.map((i) => i.id))]));
    }
    start(async () => {
      await setStage(weddingId, id);
      router.refresh();
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-8">
      {isNew && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:p-5 lg:col-span-2">
          <PartyPopper className="mt-0.5 size-5 shrink-0 text-brand" />
          <div>
            <div className="text-base font-semibold tracking-tight">Rejangiz tayyor!</div>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-2">
              Siz hozir <span className="font-semibold text-ink">{JOURNEY[curIdx].title}</span> bosqichidasiz. Quyida nima qilish kerakligi va uni qayerdan topish mumkinligi bor.
            </p>
          </div>
        </div>
      )}

      {/* Stages: a row of chips on phones… */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0 lg:hidden">
        {JOURNEY.map((x, i) => {
          const on = view === x.id;
          return (
            <button
              key={x.id}
              onClick={() => setView(x.id)}
              aria-current={on ? "step" : undefined}
              className={cn(
                "flex h-11 shrink-0 items-center gap-2 rounded-full border pl-1.5 pr-4 text-sm font-medium transition-colors",
                on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
              )}
            >
              <StageMark n={i + 1} complete={x.items.every((it) => done.has(it.id))} current={x.id === stage} inverted={on} />
              {x.short}
            </button>
          );
        })}
      </div>

      {/* …and a side list on desktop */}
      <nav className="hidden lg:sticky lg:top-24 lg:block" aria-label="Bosqichlar">
        <Card className="p-2">
          <ol className="flex flex-col gap-0.5">
            {JOURNEY.map((x, i) => {
              const on = view === x.id;
              const n = x.items.filter((it) => done.has(it.id)).length;
              return (
                <li key={x.id}>
                  <button
                    onClick={() => setView(x.id)}
                    aria-current={on ? "step" : undefined}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", on ? "bg-line-2" : "hover:bg-paper")}
                  >
                    <StageMark n={i + 1} complete={n === x.items.length} current={x.id === stage} />
                    <span className={cn("min-w-0 flex-1 text-sm leading-snug", on ? "font-semibold text-ink" : "font-medium text-ink-2")}>{x.title}</span>
                    <span className="shrink-0 text-[13px] text-muted tnum">
                      {n}/{x.items.length}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>
      </nav>

      <div className="flex min-w-0 flex-col gap-5">
        {/* Stage header */}
        <Card className="p-5 sm:p-6">
          <div className="text-[13px] font-medium text-muted">
            {viewIdx + 1}-bosqich {view === stage ? "· siz shu yerdasiz" : viewIdx < curIdx ? "· o‘tgan" : "· keyingi"}
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">{s.title}</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.hint}</p>
          <div className="mt-5 flex items-center gap-3">
            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-line-2">
              <div className="h-full rounded-full bg-ok transition-all" style={{ width: `${(doneCount / s.items.length) * 100}%` }} />
            </div>
            <span className="shrink-0 text-[13px] font-medium text-ink-2 tnum">
              {doneCount}/{s.items.length} bajarildi
            </span>
          </div>
          {canEdit && view !== stage && (
            <Button variant="secondary" className="mt-5 w-full sm:w-auto" onClick={() => goStage(view)}>
              Men hozir shu bosqichdaman
            </Button>
          )}
        </Card>

        {/* Items */}
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line-2">
            {items.map((it) => (
              <Item
                key={it.id}
                it={it}
                done={done.has(it.id)}
                other={it.side !== "UMUMIY" && it.side !== mySide}
                base={base}
                region={region}
                canEdit={canEdit}
                onToggle={() => toggle(it.id)}
                onTask={() =>
                  start(async () => {
                    const r = await journeyItemToTask(weddingId, it.id);
                    if (r.error) toast.error(r.error);
                    else toast.success("Vazifalarga qo‘shildi");
                  })
                }
              />
            ))}
          </ul>
        </Card>

        {canEdit && allDone && viewIdx < JOURNEY.length - 1 && (
          <Button size="lg" className="sm:self-end" onClick={() => goStage(JOURNEY[viewIdx + 1].id)}>
            Keyingi bosqich: {JOURNEY[viewIdx + 1].short} <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}

/** Stage number: done = check on green, the stage the family is in = brand. */
function StageMark({ n, complete, current, inverted }: { n: number; complete: boolean; current: boolean; inverted?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold tnum",
        complete ? "bg-ok text-white" : current ? "bg-brand text-white" : inverted ? "bg-white/15 text-white" : "bg-line-2 text-ink-2",
      )}
    >
      {complete ? <Check className="size-4" strokeWidth={3} /> : n}
    </span>
  );
}

function Item({
  it,
  done,
  other,
  base,
  region,
  canEdit,
  onToggle,
  onTask,
}: {
  it: JourneyItem;
  done: boolean;
  other: boolean;
  base: string;
  region: string | null;
  canEdit: boolean;
  onToggle: () => void;
  onTask: () => void;
}) {
  const href = (cat: string) => `${base}/xizmatlar?tur=${cat}${region ? `&hudud=${encodeURIComponent(region)}` : ""}`;
  const hasActions = !!it.cats?.length || !!it.link || canEdit;
  const action = "h-10 sm:h-9";
  return (
    <li className="flex items-start gap-1 py-2.5 pl-2 pr-4 sm:pl-3 sm:pr-6">
      <button onClick={onToggle} disabled={!canEdit} className="group grid size-10 shrink-0 place-items-center rounded-full" aria-label="Bajarildi" aria-pressed={done}>
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full border-2 transition-colors",
            done ? "border-ok bg-ok text-white" : "border-line group-hover:border-faint group-active:bg-ok-50",
          )}
        >
          {done && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("text-[15px] font-semibold leading-snug", done && "font-medium text-muted line-through decoration-faint")}>{it.title}</span>
          <Badge tone={it.side === "KELIN" ? "rose" : it.side === "KUYOV" ? "brand" : "neutral"}>
            {SIDE_TXT[it.side]}
            {other ? " ishi" : ""}
          </Badge>
        </div>
        {!done && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-2">{it.desc}</p>}
        {!done && hasActions && (
          <div className="mt-3 flex flex-wrap gap-2">
            {it.cats?.map((c) => (
              <ButtonLink key={c} href={href(c)} variant="secondary" size="sm" className={action}>
                <Search /> {vendorCategory(c).label}
              </ButtonLink>
            ))}
            {it.link &&
              ("url" in it.link ? (
                <a href={it.link.url} target="_blank" rel="noopener" className={buttonClass("secondary", "sm", action)}>
                  {it.link.label} <ExternalLink />
                </a>
              ) : (
                <ButtonLink href={`${base}/${it.link.to}`} variant="secondary" size="sm" className={action}>
                  {it.link.label} <ArrowRight />
                </ButtonLink>
              ))}
            {canEdit && (
              <Button variant="ghost" size="sm" className={action} onClick={onTask}>
                <ListPlus /> Vazifa qilish
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
