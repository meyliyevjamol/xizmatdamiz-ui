"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ExternalLink, ListPlus, PartyPopper, Search } from "lucide-react";
import { toast } from "sonner";
import { journeyItemToTask, setStage, toggleJourneyItem } from "@/app/actions/journey";
import { cn } from "@/lib/utils";
import { JOURNEY, stageIndex, type JourneyItem } from "@/lib/journey";
import { vendorCategory } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {isNew && (
        <Card className="flex items-start gap-3 border-0 bg-gold-50 p-4 ring-1 ring-gold-100">
          <PartyPopper className="mt-0.5 size-6 shrink-0 text-gold" />
          <div>
            <div className="text-[16px] font-bold">Rejangiz tayyor!</div>
            <p className="mt-0.5 text-[14px] text-ink-2">
              Siz hozir <b>{JOURNEY[curIdx].title}</b> bosqichidasiz. Quyida nima qilish kerakligi va uni qayerdan topish mumkinligi bor.
            </p>
          </div>
        </Card>
      )}

      {/* Stepper */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {JOURNEY.map((x, i) => {
          const complete = x.items.every((it) => done.has(it.id));
          const current = x.id === stage;
          return (
            <button
              key={x.id}
              onClick={() => setView(x.id)}
              className={cn(
                "flex h-12 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14px] font-bold transition",
                view === x.id ? "bg-ink text-white" : "bg-surface text-ink-2 ring-1 ring-line",
              )}
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full text-[13px]",
                  complete ? "bg-ok text-white" : current ? "bg-gold text-white" : view === x.id ? "bg-white/15" : "bg-line-2",
                )}
              >
                {complete ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              {x.short}
            </button>
          );
        })}
      </div>

      {/* Stage header */}
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-paper text-[30px]">{s.emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-muted">
              {viewIdx + 1}-bosqich {view === stage ? "· siz shu yerdasiz" : viewIdx < curIdx ? "· o‘tgan" : "· keyingi"}
            </div>
            <h2 className="font-display text-[28px] font-semibold leading-tight">{s.title}</h2>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-line-2">
          <div className="h-full rounded-full bg-ok transition-all" style={{ width: `${(doneCount / s.items.length) * 100}%` }} />
        </div>
        <div className="mt-2 text-[14px] font-semibold text-ink-2">
          {doneCount}/{s.items.length} bajarildi
        </div>
        {canEdit && view !== stage && (
          <Button variant="secondary" className="mt-4 w-full" onClick={() => goStage(view)}>
            Men hozir shu bosqichdaman
          </Button>
        )}
      </Card>

      {/* Items */}
      <div className="flex flex-col gap-3">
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
      </div>

      {canEdit && allDone && viewIdx < JOURNEY.length - 1 && (
        <Button size="lg" onClick={() => goStage(JOURNEY[viewIdx + 1].id)}>
          Keyingi bosqich: {JOURNEY[viewIdx + 1].short} <ArrowRight />
        </Button>
      )}
    </div>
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
  return (
    <Card className={cn("p-4 transition", done && "bg-paper/70")}>
      <div className="flex items-start gap-3">
        <button
          onClick={onToggle}
          disabled={!canEdit}
          className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border-2 transition", done ? "border-ok bg-ok text-white" : "border-line active:bg-ok-50")}
          aria-label="Bajarildi"
        >
          {done && <Check className="size-4" strokeWidth={3} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className={cn("text-[16px] font-bold leading-snug", done && "text-muted line-through decoration-faint")}>{it.title}</div>
          <span
            className={cn(
              "mt-1 inline-block rounded-full px-2 py-0.5 text-[12px] font-bold",
              it.side === "KELIN" ? "bg-rose-50 text-rose" : it.side === "KUYOV" ? "bg-brand-50 text-brand" : "bg-ok-50 text-ok",
            )}
          >
            {SIDE_TXT[it.side]}
            {other ? " ishi" : ""}
          </span>
          {!done && <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{it.desc}</p>}
        </div>
      </div>
      {!done && (
        <div className="mt-3 flex flex-wrap gap-2 pl-11">
          {it.cats?.map((c) => (
            <Link key={c} href={href(c)} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[14px] font-bold text-white">
              <Search className="size-4" /> {vendorCategory(c).label}
            </Link>
          ))}
          {it.link &&
            ("url" in it.link ? (
              <a href={it.link.url} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[14px] font-bold">
                {it.link.label} <ExternalLink className="size-3.5" />
              </a>
            ) : (
              <Link href={`${base}/${it.link.to}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[14px] font-bold">
                {it.link.label} <ArrowRight className="size-4" />
              </Link>
            ))}
          {canEdit && (
            <button onClick={onTask} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-muted hover:bg-line-2">
              <ListPlus className="size-4" /> Vazifa qilish
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
