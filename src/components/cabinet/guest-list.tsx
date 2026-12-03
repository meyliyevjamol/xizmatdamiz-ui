"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Copy, Eye, Loader2, Plus, Send, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { addGuests, deleteGuest, markGuestSent } from "@/app/actions/guests";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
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
  const message = (g: GuestRow) => `Hurmatli ${g.name}! ${names} nikoh to‘yiga sizni taklif etamiz 💍\n`;
  const status = (g: GuestRow) =>
    g.rsvp ? (g.rsvp.attending ? { label: `Keladi · ${g.rsvp.people}`, cls: "bg-ok-50 text-ok" } : { label: "Kelolmaydi", cls: "bg-rose-50 text-rose" })
    : g.openedAt ? { label: "Ochdi", cls: "bg-brand-50 text-brand" }
    : g.sentAt ? { label: "Yuborildi", cls: "bg-gold-50 text-gold-600" }
    : { label: "Yuborilmagan", cls: "bg-line-2 text-muted" };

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
      <div className="grid grid-cols-3 gap-2.5">
        <Mini label="Taklifnoma ochildi" value={views} icon={Eye} />
        <Mini label="Shaxsiy havolani ochdi" value={`${opened}/${guests.length}`} icon={Check} />
        <Mini label="Javob berdi" value={answered} icon={UserPlus} />
      </div>

      <div className="rounded-3xl border border-line bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
          <div>
            <div className="text-[16px] font-bold">Taklif ro‘yxati</div>
            <div className="text-[12.5px] text-muted">Har bir mehmonga ismi bilan alohida havola</div>
          </div>
          {canEdit && (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus /> Qo‘shish
            </Button>
          )}
        </div>

        {!published && (
          <div className="mx-4 mt-3 rounded-xl bg-gold-50 px-3 py-2 text-[13px] text-ink-2 ring-1 ring-gold-100">Havolalar ishlashi uchun avval taklifnomani e’lon qiling.</div>
        )}

        {guests.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto px-4 pt-3 [scrollbar-width:none]">
            {(
              [
                ["all", `Hammasi · ${guests.length}`],
                ["unsent", "Yuborilmagan"],
                ["opened", "Ochganlar"],
                ["answered", "Javob berganlar"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold", filter === id ? "bg-ink text-white" : "bg-line-2 text-ink-2")}>
                {label}
              </button>
            ))}
          </div>
        )}

        {guests.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <div className="text-[15px] font-bold">Hali mehmon qo‘shilmagan</div>
            <p className="max-w-sm text-[13.5px] text-muted">Ro‘yxatni nusxalab qo‘ying — har bir mehmon taklifnomani ochganda “Hurmatli Alisher aka va oilasi!” degan yozuvni ko‘radi.</p>
            {canEdit && (
              <Button onClick={() => setOpen(true)}>
                <UserPlus /> Mehmonlarni qo‘shish
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((g) => {
              const st = status(g);
              return (
                <li key={g.id} className="flex items-center gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold">{g.name}</div>
                    <span className={cn("mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-bold", st.cls)}>{st.label}</span>
                  </div>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(link(g))}&text=${encodeURIComponent(message(g))}`}
                    target="_blank"
                    onClick={() => markSent(g)}
                    className="flex h-10 items-center gap-1.5 rounded-xl bg-[#2aabee] px-3 text-[13px] font-bold text-white active:scale-[0.97]"
                  >
                    <Send className="size-4" /> Yuborish
                  </a>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(`${message(g)}${link(g)}`);
                      markSent(g);
                      toast.success("Havola nusxalandi");
                    }}
                    className="grid size-10 place-items-center rounded-xl bg-line-2 text-ink-2"
                    aria-label="Nusxalash"
                  >
                    <Copy className="size-4" />
                  </button>
                  {canEdit && (
                    <button
                      onClick={() => {
                        if (!confirm(`${g.name} ro‘yxatdan o‘chirilsinmi?`)) return;
                        setGuests((xs) => xs.filter((x) => x.id !== g.id));
                        void deleteGuest(weddingId, g.id);
                      }}
                      className="grid size-10 place-items-center rounded-xl text-faint hover:text-rose"
                      aria-label="O‘chirish"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Mehmonlarni qo‘shish">
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-[14px] text-ink-2">Har bir qatorga bitta mehmon. Ro‘yxatni telefon yozuvlaridan yoki Excel’dan nusxalab qo‘yishingiz mumkin.</p>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder={"Alisher aka va oilasi\nDilnoza opa\nKarimovlar oilasi"} className="text-[15px]" />
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-line-2 p-1">
            {[
              [null, "Umumiy"],
              ["kuyov", "Kuyov tomoni"],
              ["kelin", "Kelin tomoni"],
            ].map(([id, label]) => (
              <button key={label} type="button" onClick={() => setSide(id)} className={cn("h-10 rounded-lg text-[13px] font-bold", side === id ? "bg-surface text-brand shadow-soft" : "text-muted")}>
                {label}
              </button>
            ))}
          </div>
          <Button size="lg" onClick={add} disabled={pending || text.trim().length < 2}>
            {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} Qo‘shish
          </Button>
        </div>
      </Sheet>
    </section>
  );
}

function Mini({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof Eye }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3">
      <Icon className="size-4 text-gold" />
      <div className="mt-1.5 text-[20px] font-extrabold leading-none tnum">{value}</div>
      <div className="mt-1 text-[11.5px] leading-tight text-muted">{label}</div>
    </div>
  );
}
