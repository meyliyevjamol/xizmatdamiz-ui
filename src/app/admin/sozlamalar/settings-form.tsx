"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { changeAdminPassword, saveVendorChannel, telegramLinkUrl, type PwState } from "@/app/actions/admin-auth";
import { Panel } from "@/components/admin/ui";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function AdminSettings({ login, telegramLinked, channel }: { login: string; telegramLinked: boolean; channel: string | null }) {
  const [pw, pwAction, pwPending] = useActionState<PwState, FormData>(changeAdminPassword, undefined);
  const [pending, start] = useTransition();
  const [ch, setCh] = useState("");
  const [chTitle, setChTitle] = useState(channel);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Telegram bildirishnomalari">
        <div className="flex flex-col gap-3 p-5 text-[14px]">
          <p className="text-ink-2">Yangi xizmat qo‘shilganda Telegram’ingizga “Tasdiqlash / Rad etish” tugmalari bilan xabar keladi.</p>
          {telegramLinked && <p className="flex items-center gap-1.5 font-bold text-ok"><Check className="size-4" /> Ulangan</p>}
          <Button
            onClick={() =>
              start(async () => {
                const url = await telegramLinkUrl();
                window.open(url, "_blank");
              })
            }
            disabled={pending}
            className="bg-[#2aabee]"
          >
            {pending ? <Loader2 className="animate-spin" /> : <Send />} {telegramLinked ? "Boshqa Telegram’ni ulash" : "Telegram’ni ulash"}
          </Button>
        </div>
      </Panel>

      <Panel title="Kanal / guruhga e’lon">
        <div className="flex flex-col gap-3 p-5 text-[14px]">
          <p className="text-ink-2">Tasdiqlangan xizmatlar avtomatik shu Telegram kanal yoki guruhga joylanadi (rasm, narx, havola bilan). Avval @xizmatdamiz24_bot ni kanalga <b>admin</b> qilib qo‘shing.</p>
          {chTitle && <p className="flex items-center gap-1.5 font-bold text-ok"><Check className="size-4" /> {chTitle}</p>}
          <div className="flex gap-2">
            <Input value={ch} onChange={(e) => setCh(e.target.value)} placeholder="@kanal_nomi yoki t.me/…" className="h-11" />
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
          {chTitle && (
            <button type="button" className="self-start text-[13px] font-semibold text-muted" onClick={() => start(async () => { await saveVendorChannel(""); setChTitle(null); })}>
              Kanalni uzish
            </button>
          )}
        </div>
      </Panel>

      <Panel title={`Parolni o‘zgartirish · ${login}`}>
        <form action={pwAction} className="flex flex-col gap-3 p-5">
          <Field label="Joriy parol"><Input name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="Yangi parol" hint="Kamida 10 belgi"><Input name="password" type="password" autoComplete="new-password" required /></Field>
          <Field label="Yangi parolni takrorlang"><Input name="password2" type="password" autoComplete="new-password" required /></Field>
          {pw?.error && <p className="text-[13.5px] font-semibold text-rose">{pw.error}</p>}
          {pw?.ok && <p className="text-[13.5px] font-semibold text-ok">Parol o‘zgartirildi</p>}
          <Button disabled={pwPending}>{pwPending && <Loader2 className="animate-spin" />} Saqlash</Button>
        </form>
      </Panel>
    </div>
  );
}
