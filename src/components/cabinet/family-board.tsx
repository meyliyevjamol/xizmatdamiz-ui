"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Copy, Crown, Eye, Handshake, Link2, Loader2, Lock, Send, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { createInvite, removeMember, revokeInvite, updateMember, updateShare } from "@/app/actions/family";
import type { MemberRow } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { RELATIONS } from "@/lib/wedding-data";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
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
const SCOPE_HELP = [
  { icon: Lock, t: "Shaxsiy", d: "faqat yozgan odam ko‘radi (ota-onasi ham ko‘rmaydi)" },
  { icon: UsersRound, t: "O‘z tomoni", d: "faqat sizning tomoningiz ko‘radi" },
  { icon: Handshake, t: "Umumiy", d: "ikkala tomon ham ko‘radi" },
];
const SHARE_OPTIONS: [Share, string][] = [
  ["HIDDEN", "Yashirin"],
  ["SUMMARY", "Jami"],
  ["FULL", "To‘liq"],
];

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
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {(["KUYOV", "KELIN"] as const).map((side) => {
          const list = members.filter((m) => m.side === side);
          const sideInvites = invites.filter((i) => i.side === side);
          const canInvite = perms[`invite${side}`];
          const canManage = perms[`manage${side}`];
          const kelin = side === "KELIN";
          const open = inviting === side;
          // one primary on the page: inviting to your own side (until an invite panel is open)
          const inviteVariant = open ? "soft" : inviting === null && side === mySide ? "primary" : "secondary";
          return (
            <Card key={side} className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <Badge tone={kelin ? "rose" : "brand"}>{SIDE_LABEL[side]}</Badge>
                  <h3 className="mt-1.5 truncate text-lg font-semibold tracking-tight">{kelin ? names.bride : names.groom} oilasi</h3>
                </div>
                {canInvite && (
                  <Button
                    size="sm"
                    variant={inviteVariant}
                    onClick={() => setInviting(open ? null : side)}
                    className="h-10 shrink-0 sm:h-9"
                  >
                    {open ? <X /> : <UserPlus />} {open ? "Yopish" : "Taklif qilish"}
                  </Button>
                )}
              </div>

              {open && (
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

              <ul className="divide-y divide-line-2 border-t border-line-2">
                {list.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-5 py-3.5">
                    <Avatar name={m.fullName} tone={kelin ? "rose" : "brand"} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="min-w-0 truncate text-[15px] font-semibold">{m.fullName}</span>
                        {m.userId === meId && <Badge>Siz</Badge>}
                        {m.isCouple && <Badge tone={kelin ? "rose" : "brand"}>{kelin ? "Kelin" : "Kuyov"}</Badge>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                        {m.role === "OWNER" && <Crown className="size-3.5 shrink-0" />}
                        <span>
                          {m.relation && !m.isCouple ? `${m.relation} · ` : ""}
                          {ROLE_LABEL[m.role]}
                        </span>
                        {m.hasTelegram && (
                          <span className="inline-flex items-center gap-1" title="Telegram ulangan">
                            · <Send className="size-3.5 shrink-0" /> Telegram
                          </span>
                        )}
                      </div>
                    </div>
                    {canManage && m.role !== "OWNER" && m.userId !== meId && (
                      <div className="flex w-full items-center gap-1 pl-14 sm:w-auto sm:pl-0">
                        <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
                          <Select
                            aria-label="Rol"
                            value={m.role}
                            onChange={(e) => run(() => updateMember(m.id, { role: e.target.value as Role }), "Rol o‘zgartirildi")}
                            className="h-10 rounded-lg pl-3 sm:h-9 sm:text-[13px]"
                          >
                            {(["ADMIN", "MEMBER", "VIEWER"] as Role[])
                              .filter((r) => r !== "ADMIN" || perms.isOwner || side === mySide)
                              .map((r) => (
                                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                              ))}
                          </Select>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => confirm(`${m.fullName} to‘ydan chiqarilsinmi?`) && run(() => removeMember(m.id), "Chiqarildi")}
                          className="shrink-0 text-muted hover:bg-rose-50 hover:text-rose sm:size-9"
                          aria-label="Chiqarish"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
                {!list.length && (
                  <li className="px-5 py-8 text-center">
                    <div className="text-[15px] font-semibold text-ink">Hali hech kim qo‘shilmagan</div>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                      {canInvite ? `${SIDE_LABEL[side]} boshlig‘iga (masalan, otasiga) taklif havolasini yuboring.` : "To‘y egasi taklif qilishi kerak."}
                    </p>
                  </li>
                )}
              </ul>

              {canInvite && sideInvites.length > 0 && (
                <div className="border-t border-line-2 px-5 py-4">
                  <div className="mb-1 text-[13px] font-medium text-muted">Faol taklif havolalari</div>
                  <ul className="flex flex-col">
                    {sideInvites.map((i) => (
                      <li key={i.id} className="flex items-center gap-1 text-[13px]">
                        <Link2 className="mr-1 size-4 shrink-0 text-muted" />
                        <span className="min-w-0 flex-1 truncate text-ink-2">
                          <span className="font-semibold text-ink">{i.isCouple ? (kelin ? "Kelin" : "Kuyov") : i.relation ?? "A’zo"}</span> · {ROLE_LABEL[i.role]} ·{" "}
                          <span className="tnum">{i.uses}/{i.maxUses}</span>
                        </span>
                        <CopyBtn text={i.url} />
                        <Button variant="danger" size="sm" className="h-10 px-2.5 sm:h-9" onClick={() => run(() => revokeInvite(i.id), "Bekor qilindi")}>
                          Bekor
                        </Button>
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
      <Card>
        <CardHeader
          title="Ikkinchi tomonga nimani ko‘rsatamiz?"
          description="Shaxsiy yozuvlar hech qachon ko‘rsatilmaydi. Buni faqat tomon boshlig‘i o‘zgartiradi."
        />
        <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
          {!perms.manageKUYOV && !perms.manageKELIN && <p className="text-sm text-muted">Buni faqat tomon boshlig‘i o‘zgartiradi.</p>}
          {(["KUYOV", "KELIN"] as const).filter((side) => perms[`manage${side}`]).map((side) => {
            const exp = side === "KUYOV" ? share.shareExpKuyov : share.shareExpKelin;
            const tasks = side === "KUYOV" ? share.shareTasksKuyov : share.shareTasksKelin;
            const editable = perms[`manage${side}`];
            const otherName = SIDE_LABEL[side === "KUYOV" ? "KELIN" : "KUYOV"].toLowerCase();
            return (
              <div key={side} className="rounded-xl border border-line p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">
                    {SIDE_LABEL[side]} → {otherName}ga
                  </span>
                  {!editable && <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted"><Lock className="size-3.5" /> faqat ko‘rish</span>}
                </div>
                <div className="mb-1.5 text-[13px] font-medium text-ink-2">Xarajatlar</div>
                <div role="radiogroup" aria-label="Xarajatlar" className="grid grid-cols-3 gap-1 rounded-xl bg-line-2 p-1">
                  {SHARE_OPTIONS.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={exp === id}
                      disabled={!editable || pending}
                      onClick={() => run(() => updateShare(weddingId, side, { expenses: id }), "Saqlandi")}
                      className={cn(
                        "h-10 rounded-lg px-2 text-sm font-semibold transition disabled:cursor-not-allowed",
                        exp === id ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-4 border-t border-line-2 pt-4">
                  {editable ? (
                    <Switch checked={tasks} onChange={(v) => run(() => updateShare(weddingId, side, { tasks: v }), "Saqlandi")} label="Vazifalarni ko‘rsatish" description="Tomon vazifalari ikkinchi tomonga ham ko‘rinadi" />
                  ) : (
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Vazifalar</span>
                      <span className="text-muted">{tasks ? "ko‘rsatiladi" : "yashirin"}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <details className="group rounded-2xl border border-line bg-surface [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex list-none items-center gap-3 px-5 py-4">
          <Eye className="size-5 shrink-0 text-muted" />
          <span className="min-w-0 flex-1 text-[15px] font-semibold">Kim nimani ko‘radi?</span>
          <span className="text-[13px] font-medium text-brand group-open:hidden">Ko‘rish</span>
          <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <ul className="flex flex-col gap-3 border-t border-line-2 px-5 py-4 text-sm leading-relaxed text-ink-2">
          {SCOPE_HELP.map((x) => (
            <li key={x.t} className="flex items-start gap-3">
              <x.icon className="mt-1 size-4 shrink-0 text-muted" />
              <span>
                <span className="font-semibold text-ink">{x.t}</span> — {x.d}
              </span>
            </li>
          ))}
        </ul>
      </details>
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
    <div className="border-t border-line-2 bg-paper px-5 py-5">
      {url ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ok">
            <Check className="size-4 shrink-0" /> Taklif havolasi tayyor — 7 kun amal qiladi
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pl-3.5">
            <span className="min-w-0 flex-1 truncate text-sm text-ink-2">{url}</span>
            <CopyBtn text={url} big />
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("To‘yni birga rejalashtiramiz! Qo‘shilish uchun havolani oching:")}`}
              target="_blank"
              className={buttonClass("secondary", "md")}
            >
              <Send /> Telegram’da yuborish
            </a>
            <Button variant="ghost" onClick={() => setUrl(null)}>Yana taklif</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-2 text-[13px] font-medium text-ink-2">Kimni taklif qilasiz?</div>
            <div className="flex flex-wrap gap-2">
              {!coupleTaken && (
                <Chip active={isCouple} onClick={() => pick("__couple")}>
                  {kelin ? "Kelinning o‘zi" : "Kuyovning o‘zi"} ({coupleName})
                </Chip>
              )}
              {RELATIONS.map((r) => (
                <Chip key={r} active={who === r} onClick={() => pick(r)}>{r}</Chip>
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
                  aria-pressed={role === r}
                  onClick={() => setRole(r)}
                  className={cn("rounded-xl border p-3 text-left transition-colors", role === r ? "border-brand bg-brand-50" : "border-line bg-surface hover:border-faint")}
                >
                  <div className="text-sm font-semibold">{ROLE_LABEL[r]}</div>
                  <div className="mt-0.5 text-[13px] leading-snug text-muted">{ROLE_HINT[r]}</div>
                </button>
              ))}
          </div>
          <Button
            className="sm:self-start"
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

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-10 rounded-full border px-3.5 text-[13px] font-medium transition-colors sm:h-9",
        active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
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
      aria-label={big ? undefined : "Nusxalash"}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setOk(true);
        toast.success("Nusxalandi");
        setTimeout(() => setOk(false), 1500);
      }}
      className={big ? buttonClass("primary", "sm", "h-10 shrink-0 sm:h-9") : buttonClass("ghost", "icon", "shrink-0 sm:size-9")}
    >
      {ok ? <Check /> : <Copy />} {big && (ok ? "Nusxalandi" : "Nusxalash")}
    </button>
  );
}
