"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy, Loader2, Plus, Send, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { addGuests, deleteGuest, markGuestSent } from "@/app/actions/guests";
import { Sheet } from "@/components/ui/sheet";
import { Button, buttonClass } from "@/components/ui/button";
import { Badge, Card, Empty, type Tone } from "@/components/ui/card";
import { Segmented, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export type GuestRow = {
  id: string;
  name: string;
  code: string;
  side: string | null;
  sentAt: string | null;
  openedAt: string | null;
  views: number;
  rsvp: { attending: boolean; people: number } | null;
};

type Filter = "all" | "unsent" | "opened" | "answered";

/** `side` is null for “Umumiy”; the segmented control needs a string id for it. */
const SIDES = [
  { id: "", label: "Umumiy" },
  { id: "kuyov", label: "Kuyov tomoni" },
  { id: "kelin", label: "Kelin tomoni" },
] as const;

export function GuestList({
  weddingId,
  url,
  names,
  guests: initial,
  views,
  canEdit,
  published,
}: {
  weddingId: string;
  url: string;
  names: string;
  guests: GuestRow[];
  views: number;
  canEdit: boolean;
  published: boolean;
}) {
  const [guests, setGuests] = useState(initial);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [side, setSide] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [pending, start] = useTransition();

  const link = (g: GuestRow) => `${url}?g=${g.code}`;
  const message = (g: GuestRow) => `Hurmatli ${g.name}! ${names} nikoh to‘yiga sizni taklif etamiz\n`;
  const status = (g: GuestRow): { label: string; tone: Tone } =>
    g.rsvp ? (g.rsvp.attending ? { label: `Keladi · ${g.rsvp.people}`, tone: "ok" } : { label: "Kelolmaydi", tone: "rose" })
    : g.openedAt ? { label: "Ochdi", tone: "brand" }
    : g.sentAt ? { label: "Yuborildi", tone: "warn" }
    : { label: "Yuborilmagan", tone: "neutral" };

  const shown = useMemo(
    () =>
      guests.filter((g) =>
        filter === "unsent" ? !g.sentAt : filter === "opened" ? !!g.openedAt : filter === "answered" ? !!g.rsvp : true,
      ),
    [guests, filter],
  );
  const opened = guests.filter((g) => g.openedAt).length;
  const answered = guests.filter((g) => g.rsvp).length;

  const markSent = (g: GuestRow) => {
    if (g.sentAt) return;
    setGuests((xs) => xs.map((x) => (x.id === g.id ? { ...x, sentAt: new Date().toISOString() } : x)));
    void markGuestSent(weddingId, g.id).catch(() => {});
  };

  const add = () =>
    start(async () => {
      try {
        const r = await addGuests(weddingId, text, side);
        toast.success(`${r.added} ta mehmon qo‘shildi`);
        setText("");
        setOpen(false);
        location.reload();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Xatolik");
      }
    });

  return (
    <section className="flex flex-col gap-4">
      <Card className="grid grid-cols-3 divide-x divide-line-2">
        <Mini label="Taklifnoma ochildi" value={views} />
        <Mini label="Shaxsiy havolani ochdi" value={`${opened}/${guests.length}`} />
        <Mini label="Javob berdi" value={answered} />
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight">Taklif ro‘yxati</h2>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">Har bir mehmonga ismi bilan alohida havola</p>
          </div>
          {/* with an empty list the same action sits in the empty state below */}
          {canEdit && guests.length > 0 && (
            <Button size="sm" className="h-10 shrink-0" onClick={() => setOpen(true)}>
              <Plus /> Qo‘shish
            </Button>
          )}
        </div>

        {!published && (
          <div role="note" className="mx-4 mt-3 rounded-xl bg-warn-50 px-3.5 py-2.5 text-sm font-medium leading-snug text-warn sm:mx-6">
            Havolalar ishlashi uchun avval taklifnomani e’lon qiling.
          </div>
        )}

        {guests.length === 0 ? (
          <Empty title="Hali mehmon qo‘shilmagan" className="border-0 px-4 pb-8 pt-7">
            <p>Ro‘yxatni nusxalab qo‘ying — har bir mehmon taklifnomani ochganda “Hurmatli Alisher aka va oilasi!” degan yozuvni ko‘radi.</p>
            {canEdit && (
              <Button className="mt-5" onClick={() => setOpen(true)}>
                <UserPlus /> Mehmonlarni qo‘shish
              </Button>
            )}
          </Empty>
        ) : (
          <>
            <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto px-4 sm:flex-wrap sm:px-6">
              {(
                [
                  ["all", `Hammasi · ${guests.length}`],
                  ["unsent", "Yuborilmagan"],
                  ["opened", "Ochganlar"],
                  ["answered", "Javob berganlar"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  aria-pressed={filter === id}
                  className={cn(
                    "h-10 shrink-0 rounded-full border px-3.5 text-[13px] font-medium tnum transition-colors",
                    filter === id ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <ul className="mt-3 divide-y divide-line-2 border-t border-line-2">
              {shown.map((g) => {
                const st = status(g);
                return (
                  // phones: name and status on the first line, actions on the second; one line from `sm` up
                  <li key={g.id} className="flex flex-wrap items-center gap-x-1 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-6">
                    <div className="flex min-w-0 basis-full items-center gap-2 sm:flex-1 sm:basis-0">
                      <span className="truncate text-[15px] font-medium">{g.name}</span>
                      <Badge tone={st.tone} className="shrink-0 tnum">{st.label}</Badge>
                    </div>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(link(g))}&text=${encodeURIComponent(message(g))}`}
                      target="_blank"
                      onClick={() => markSent(g)}
                      className={buttonClass("soft", "sm", "h-10")}
                    >
                      <Send className="text-[#229ed9]" /> Yuborish
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(`${message(g)}${link(g)}`);
                        markSent(g);
                        toast.success("Havola nusxalandi");
                      }}
                      className={buttonClass("ghost", "icon")}
                      aria-label="Nusxalash"
                      title="Nusxalash"
                    >
                      <Copy />
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm(`${g.name} ro‘yxatdan o‘chirilsinmi?`)) return;
                          setGuests((xs) => xs.filter((x) => x.id !== g.id));
                          void deleteGuest(weddingId, g.id);
                        }}
                        className={buttonClass("ghost", "icon", "ml-auto text-faint hover:bg-rose-50 hover:text-rose sm:ml-0")}
                        aria-label="O‘chirish"
                        title="O‘chirish"
                      >
                        <Trash2 />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {shown.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">Hech narsa topilmadi</p>}
          </>
        )}
      </Card>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Mehmonlarni qo‘shish"
        footer={
          <Button size="lg" className="w-full" onClick={add} disabled={pending || text.trim().length < 2}>
            {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} Qo‘shish
          </Button>
        }
      >
        <div className="flex flex-col gap-4 pb-1">
          <p className="text-sm leading-relaxed text-muted">Har bir qatorga bitta mehmon. Ro‘yxatni telefon yozuvlaridan yoki Excel’dan nusxalab qo‘yishingiz mumkin.</p>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder={"Alisher aka va oilasi\nDilnoza opa\nKarimovlar oilasi"} />
          <Segmented label="Tomon" value={side ?? ""} onChange={(id) => setSide(id || null)} options={SIDES} />
        </div>
      </Sheet>
    </section>
  );
}

function Mini({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="px-3 py-3.5 sm:px-6 sm:py-4">
      <div className="text-xl font-bold tracking-tight tnum">{value}</div>
      <div className="mt-0.5 text-xs leading-snug text-muted">{label}</div>
    </div>
  );
}
