"use client";

import { useActionState, useState, useTransition, type ReactNode } from "react";
import { Check, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { changeAdminPassword, saveVendorChannel, telegramLinkUrl, type PwState } from "@/app/actions/admin-auth";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function AdminSettings({ login, telegramLinked, channel }: { login: string; telegramLinked: boolean; channel: string | null }) {
  const [pw, pwAction, pwPending] = useActionState<PwState, FormData>(changeAdminPassword, undefined);
  const [pending, start] = useTransition();
  const [ch, setCh] = useState("");
  const [chTitle, setChTitle] = useState(channel);

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <Section title="Telegram bildirishnomalari" description="Yangi xizmat qo‘shilganda Telegram’ingizga “Tasdiqlash / Rad etish” tugmalari bilan xabar keladi.">
        {telegramLinked && (
          <Badge tone="ok" className="self-start">
            <Check className="size-3.5" /> Ulangan
          </Badge>
        )}
        <Button
          onClick={() =>
            start(async () => {
              const url = await telegramLinkUrl();
              window.open(url, "_blank");
            })
          }
          disabled={pending}
          className="bg-[#229ed9] hover:bg-[#1c8dc4] sm:self-start"
        >
          {pending ? <Loader2 className="animate-spin" /> : <Send />} {telegramLinked ? "Boshqa Telegram’ni ulash" : "Telegram’ni ulash"}
        </Button>
      </Section>

      <Section
        title="Kanal / guruhga e’lon"
        description={
          <>
            Tasdiqlangan xizmatlar avtomatik shu Telegram kanal yoki guruhga joylanadi (rasm, narx, havola bilan). Avval @xizmatdamiz24_bot ni kanalga <span className="font-semibold text-ink-2">admin</span> qilib qo‘shing.
          </>
        }
      >
        {chTitle && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="ok" className="min-w-0">
              <Check className="size-3.5 shrink-0" /> <span className="truncate">{chTitle}</span>
            </Badge>
            <Button type="button" variant="ghost" size="sm" className="-mr-2" onClick={() => start(async () => { await saveVendorChannel(""); setChTitle(null); })}>
              Kanalni uzish
            </Button>
          </div>
        )}
        <div className="flex gap-2">
          <Input value={ch} onChange={(e) => setCh(e.target.value)} placeholder="@kanal_nomi yoki t.me/…" aria-label="Kanal yoki guruh" className="min-w-0" />
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await saveVendorChannel(ch);
                if (r.error) return void toast.error(r.error);
                setChTitle(("title" in r && r.title) || null);
                setCh("");
                toast.success(ch ? "Kanal ulandi" : "Kanal o‘chirildi");
              })
            }
          >
            Saqlash
          </Button>
        </div>
      </Section>

      <Section title="Parolni o‘zgartirish" description={<>Login: <span className="font-semibold text-ink-2">{login}</span></>}>
        <form action={pwAction} className="flex flex-col gap-4">
          <Field label="Joriy parol"><Input name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="Yangi parol" hint="Kamida 10 belgi"><Input name="password" type="password" autoComplete="new-password" required /></Field>
          <Field label="Yangi parolni takrorlang"><Input name="password2" type="password" autoComplete="new-password" required /></Field>
          {pw?.error && <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose">{pw.error}</div>}
          {pw?.ok && <div role="status" className="rounded-xl bg-ok-50 px-3.5 py-2.5 text-sm font-medium text-ok">Parol o‘zgartirildi</div>}
          <Button disabled={pwPending} className="sm:self-start">{pwPending && <Loader2 className="animate-spin" />} Saqlash</Button>
        </form>
      </Section>
    </div>
  );
}

/** One settings block: what it is on the left, its controls in a card on the right (stacked on phones). */
function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <div>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      <Card className="flex flex-col gap-4 p-5 sm:p-6">{children}</Card>
    </section>
  );
}
