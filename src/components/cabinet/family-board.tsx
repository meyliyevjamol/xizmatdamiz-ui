"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Crown, Eye, EyeOff, Handshake, Link2, Loader2, Lock, Send, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { createInvite, removeMember, revokeInvite, updateMember, updateShare } from "@/app/actions/family";
import type { MemberRow } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { RELATIONS } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, Switch } from "@/components/ui/field";
import { Avatar } from "./avatar";

type Side = "KUYOV" | "KELIN";
type Role = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
type Share = "HIDDEN" | "SUMMARY" | "FULL";
const SIDE_LABEL: Record<Side, string> = { KUYOV: "Kuyov tomoni", KELIN: "Kelin tomoni" };
const ROLE_LABEL: Record<Role, string> = { OWNER: "To‘y egasi", ADMIN: "Tomon boshlig‘i", MEMBER: "A’zo", VIEWER: "Kuzatuvchi" };
const ROLE_HINT: Record<Role, string> = {
  OWNER: "Hamma narsani boshqaradi",
  ADMIN: "O‘z tomonini boshqaradi, ruxsatlarni beradi",
  MEMBER: "Xarajat va vazifa qo‘shadi, tahrirlaydi",
  VIEWER: "Faqat ko‘radi",
};

export type InviteRow = { id: string; side: Side; role: Role; relation: string | null; isCouple: boolean; uses: number; maxUses: number; expiresAt: string; url: string };

export function FamilyBoard({
  weddingId,
  meId,
  mySide,
  members,
  invites,
  share,
  perms,
  names,
}: {
  weddingId: string;
  meId: string;
  mySide: Side;
  members: MemberRow[];
  invites: InviteRow[];
  share: { shareExpKuyov: Share; shareExpKelin: Share; shareTasksKuyov: boolean; shareTasksKelin: boolean };
  perms: { inviteKUYOV: boolean; inviteKELIN: boolean; manageKUYOV: boolean; manageKELIN: boolean; isOwner: boolean };
  names: { groom: string; bride: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [inviting, setInviting] = useState<Side | null>(null);

  const run = (fn: () => Promise<unknown>, ok?: string) =>
    start(async () => {
      try {
        await fn();
        if (ok) toast.success(ok);
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Xatolik");
      }
    });

  return (
    <div className="flex flex-col gap-5">
      <details className="group rounded-2xl border border-line bg-surface shadow-soft [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gold-50 text-gold"><Eye className="size-[18px]" /></span>
          <span className="flex-1 text-[15px] font-bold">Kim nimani ko‘radi?</span>
          <span className="text-[13px] font-semibold text-brand group-open:hidden">Ko‘rish</span>
        </summary>
        <div className="flex flex-col gap-3 border-t border-line px-4 py-4 text-[14px]">
          {[
            { icon: Lock, t: "Shaxsiy", d: "faqat yozgan odam ko‘radi (ota-onasi ham ko‘rmaydi)", c: "text-gold-600" },
            { icon: UsersRound, t: "O‘z tomoni", d: "faqat sizning tomoningiz ko‘radi", c: "text-brand" },
            { icon: Handshake, t: "Umumiy", d: "ikkala tomon ham ko‘radi", c: "text-ok" },
          ].map((x) => (
            <div key={x.t} className="flex items-start gap-2.5">
              <x.icon className={cn("mt-0.5 size-4 shrink-0", x.c)} />
              <span><b>{x.t}</b> — {x.d}</span>
            </div>
          ))}
        </div>
      </details>

      <div className="grid gap-5 lg:grid-cols-2">
        {(["KUYOV", "KELIN"] as const).map((side) => {
          const list = members.filter((m) => m.side === side);
          const sideInvites = invites.filter((i) => i.side === side);
          const canInvite = perms[`invite${side}`];
          const canManage = perms[`manage${side}`];
          const kelin = side === "KELIN";
          return (
            <Card key={side} className="overflow-hidden">
              <div className={cn("flex items-center justify-between gap-3 px-5 py-4", kelin ? "bg-rose-50/60" : "bg-brand-50/60")}>
                <div>
                  <div className={cn("text-[11.5px] font-bold uppercase tracking-wider", kelin ? "text-rose" : "text-brand")}>{SIDE_LABEL[side]}</div>
                  <div className="font-display text-[22px] font-semibold leading-tight">{kelin ? names.bride : names.groom} oilasi</div>
                </div>
                {canInvite && (
                  <Button size="sm" variant={inviting === side ? "secondary" : "primary"} onClick={() => setInviting(inviting === side ? null : side)} className={kelin && inviting !== side ? "bg-rose hover:bg-rose/90" : ""}>
                    {inviting === side ? <X /> : <UserPlus />} {inviting === side ? "Yopish" : "Taklif qilish"}
                  </Button>
                )}
              </div>

              {inviting === side && (
                <InvitePanel
                  side={side}
                  canInviteAdmin={perms.isOwner || side === mySide}
                  coupleTaken={list.some((m) => m.isCouple)}
                  coupleName={kelin ? names.bride : names.groom}
                  onCreate={async (input) => {
                    const r = await createInvite(weddingId, { ...input, side });
                    if (r.error) toast.error(r.error);
                    else router.refresh();
                    return r.url ?? null;
                  }}
                />
              )}

              <ul className="divide-y divide-line-2">
                {list.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Avatar name={m.fullName} tone={kelin ? "rose" : "brand"} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[14px] font-bold">{m.fullName}</span>
                        {m.userId === meId && <span className="rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-white">Siz</span>}
                        {m.isCouple && <span className="rounded-full bg-gold-50 px-1.5 py-px text-[10px] font-bold text-gold-600 ring-1 ring-gold-100">{kelin ? "Kelin" : "Kuyov"}</span>}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted">
                        {m.role === "OWNER" && <Crown className="size-3.5 text-gold" />}
                        {m.relation && !m.isCouple ? `${m.relation} · ` : ""}
                        {ROLE_LABEL[m.role]}
                        {m.hasTelegram && <span className="ml-1 text-[#2aabee]" title="Telegram ulangan">● Telegram</span>}
                      </div>
                    </div>
                    {canManage && m.role !== "OWNER" && m.userId !== meId && (
                      <div className="flex items-center gap-1">
                        <div className="w-[150px]">
                          <Select
                            value={m.role}
                            onChange={(e) => run(() => updateMember(m.id, { role: e.target.value as Role }), "Rol o‘zgartirildi")}
                            className="h-9 rounded-lg text-[12.5px]"
                          >
                            {(["ADMIN", "MEMBER", "VIEWER"] as Role[])
                              .filter((r) => r !== "ADMIN" || perms.isOwner || side === mySide)
                              .map((r) => (
                                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                              ))}
                          </Select>
                        </div>
                        <button
                          onClick={() => confirm(`${m.fullName} to‘ydan chiqarilsinmi?`) && run(() => removeMember(m.id), "Chiqarildi")}
                          className="grid size-9 place-items-center rounded-lg text-faint transition hover:bg-rose-50 hover:text-rose"
                          aria-label="Chiqarish"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
                {!list.length && (
                  <li className="px-5 py-8 text-center">
                    <div className="text-[13.5px] font-semibold text-ink-2">Hali hech kim qo‘shilmagan</div>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {canInvite ? `${SIDE_LABEL[side]} boshlig‘iga (masalan, otasiga) taklif havolasini yuboring.` : "To‘y egasi taklif qilishi kerak."}
                    </p>
                  </li>
                )}
              </ul>

              {canInvite && sideInvites.length > 0 && (
                <div className="border-t border-line bg-paper/60 px-5 py-3">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-faint">Faol taklif havolalari</div>
                  <ul className="flex flex-col gap-1.5">
                    {sideInvites.map((i) => (
                      <li key={i.id} className="flex items-center gap-2 text-[12.5px]">
                        <Link2 className="size-3.5 shrink-0 text-faint" />
                        <span className="min-w-0 flex-1 truncate">
                          <b>{i.isCouple ? (kelin ? "Kelin" : "Kuyov") : i.relation ?? "A’zo"}</b> · {ROLE_LABEL[i.role]} · {i.uses}/{i.maxUses}
                        </span>
                        <CopyBtn text={i.url} />
                        <button onClick={() => run(() => revokeInvite(i.id), "Bekor qilindi")} className="rounded-md px-1.5 py-1 font-semibold text-rose hover:bg-rose-50">
                          Bekor
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Sharing */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold ring-1 ring-gold-100">
            <Eye className="size-5" />
          </span>
          <div>
            <h3 className="text-[15px] font-bold">Ikkinchi tomonga nimani ko‘rsatamiz?</h3>
            <p className="mt-0.5 text-[13px] text-muted">Shaxsiy yozuvlar hech qachon ko‘rsatilmaydi. Buni faqat tomon boshlig‘i o‘zgartiradi.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {!perms.manageKUYOV && !perms.manageKELIN && <p className="text-[13.5px] text-muted">Buni faqat tomon boshlig‘i o‘zgartiradi.</p>}
          {(["KUYOV", "KELIN"] as const).filter((side) => perms[`manage${side}`]).map((side) => {
            const exp = side === "KUYOV" ? share.shareExpKuyov : share.shareExpKelin;
            const tasks = side === "KUYOV" ? share.shareTasksKuyov : share.shareTasksKelin;
            const editable = perms[`manage${side}`];
            const otherName = SIDE_LABEL[side === "KUYOV" ? "KELIN" : "KUYOV"].toLowerCase();
            return (
              <div key={side} className={cn("rounded-2xl border p-4", side === mySide ? "border-brand/30 bg-brand-50/30" : "border-line bg-paper/50")}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13.5px] font-bold">
                    {SIDE_LABEL[side]} → {otherName}ga
                  </span>
                  {!editable && <span className="flex items-center gap-1 text-[11.5px] font-semibold text-faint"><Lock className="size-3" /> faqat ko‘rish</span>}
                </div>
                <div className="mb-1.5 text-[12px] font-semibold text-muted">Xarajatlar</div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-line-2 p-1">
                  {(
                    [
                      ["HIDDEN", "Yashirin", EyeOff],
                      ["SUMMARY", "Jami", Eye],
                      ["FULL", "To‘liq", Eye],
                    ] as [Share, string, typeof Eye][]
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      disabled={!editable || pending}
                      onClick={() => run(() => updateShare(weddingId, side, { expenses: id }), "Saqlandi")}
                      className={cn(
                        "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12px] font-bold transition disabled:cursor-not-allowed",
                        exp === id ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink",
                      )}
                    >
                      <Icon className="size-3.5" /> {label}
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  {editable ? (
                    <Switch checked={tasks} onChange={(v) => run(() => updateShare(weddingId, side, { tasks: v }), "Saqlandi")} label="Vazifalarni ko‘rsatish" description="Tomon vazifalari ikkinchi tomonga ham ko‘rinadi" />
                  ) : (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold">Vazifalar</span>
                      <span className="text-muted">{tasks ? "ko‘rsatiladi" : "yashirin"}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function InvitePanel({
  side,
  canInviteAdmin,
  coupleTaken,
  coupleName,
  onCreate,
}: {
  side: Side;
  canInviteAdmin: boolean;
  coupleTaken: boolean;
  coupleName: string;
  onCreate: (i: { role: Role; relation: string | null; isCouple: boolean; maxUses: number }) => Promise<string | null>;
}) {
  const defaultRole = (w: string): Role => (canInviteAdmin && (w === "Otasi" || w === "Onasi") ? "ADMIN" : "MEMBER");
  const [who, setWho] = useState<string>(coupleTaken ? "Otasi" : "__couple");
  const [role, setRole] = useState<Role>(defaultRole(coupleTaken ? "Otasi" : "__couple"));
  const pick = (w: string) => {
    setWho(w);
    setRole(defaultRole(w));
  };
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isCouple = who === "__couple";
  const kelin = side === "KELIN";

  return (
    <div className="border-b border-line bg-paper/70 px-5 py-4">
      {url ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[13.5px] font-bold text-ok">
            <Check className="size-4" /> Taklif havolasi tayyor — 7 kun amal qiladi
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pl-3">
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{url}</span>
            <CopyBtn text={url} big />
          </div>
          <div className="flex gap-2">
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("To‘yni birga rejalashtiramiz! Qo‘shilish uchun havolani oching:")}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#2aabee] px-3 text-[13px] font-semibold text-white"
            >
              <Send className="size-4" /> Telegram’da yuborish
            </a>
            <Button variant="ghost" size="sm" onClick={() => setUrl(null)}>Yana taklif</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <div className="mb-1.5 text-[12.5px] font-semibold text-ink-2">Kimni taklif qilasiz?</div>
            <div className="flex flex-wrap gap-1.5">
              {!coupleTaken && (
                <Chip active={isCouple} onClick={() => pick("__couple")} tone={kelin ? "rose" : "brand"}>
                  {kelin ? "Kelinning o‘zi" : "Kuyovning o‘zi"} ({coupleName})
                </Chip>
              )}
              {RELATIONS.map((r) => (
                <Chip key={r} active={who === r} onClick={() => pick(r)} tone={kelin ? "rose" : "brand"}>{r}</Chip>
              ))}
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {(["ADMIN", "MEMBER", "VIEWER"] as Role[])
              .filter((r) => r !== "ADMIN" || canInviteAdmin)
              .map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={cn("rounded-xl border p-2.5 text-left transition", role === r ? "border-brand bg-brand-50 ring-1 ring-brand" : "border-line bg-surface hover:border-faint/60")}
                >
                  <div className="text-[13px] font-bold">{ROLE_LABEL[r]}</div>
                  <div className="text-[11.5px] leading-snug text-muted">{ROLE_HINT[r]}</div>
                </button>
              ))}
          </div>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const u = await onCreate({ role, relation: isCouple ? (kelin ? "Kelin" : "Kuyov") : who, isCouple, maxUses: 1 });
              setBusy(false);
              if (u) setUrl(u);
            }}
          >
            {busy ? <Loader2 className="animate-spin" /> : <Link2 />} Havola yaratish
          </Button>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children, tone }: { active: boolean; onClick: () => void; children: React.ReactNode; tone: "rose" | "brand" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition",
        active ? (tone === "rose" ? "bg-rose text-white" : "bg-brand text-white") : "bg-surface text-ink-2 ring-1 ring-line hover:ring-faint/60",
      )}
    >
      {children}
    </button>
  );
}

function CopyBtn({ text, big }: { text: string; big?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setOk(true);
        toast.success("Nusxalandi");
        setTimeout(() => setOk(false), 1500);
      }}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg font-semibold text-brand transition hover:bg-brand-50",
        big ? "h-9 bg-brand px-3 text-[13px] text-white hover:bg-brand-600" : "px-1.5 py-1",
      )}
    >
      {ok ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {big && (ok ? "Nusxalandi" : "Nusxalash")}
    </button>
  );
}
