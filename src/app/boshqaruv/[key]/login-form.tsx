"use client";

import { useActionState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { loginAdmin, setupAdmin, type AdminFormState } from "@/app/actions/admin-auth";
import { LogoMark, Wordmark } from "@/components/brand";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function AdminLoginForm({ k, setup }: { k: string; setup: boolean }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>((setup ? setupAdmin : loginAdmin).bind(null, k), undefined);
  return (
    <div className="grid min-h-dvh place-items-center bg-[#0f2f2a] px-5 py-10">
      <form action={action} className="w-full max-w-sm rounded-3xl bg-paper p-7 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-10" />
          <Wordmark size="sm" />
        </div>
        <div className="mt-6 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.14em] text-gold-600">
          <LockKeyhole className="size-4" /> Boshqaruv paneli
        </div>
        <h1 className="mt-1 font-display text-[30px] font-semibold leading-tight">{setup ? "Admin hisobini yarating" : "Kirish"}</h1>
        {setup && <p className="mt-1 text-[13.5px] text-muted">Bir martalik: login va parolni o‘zingiz o‘ylab toping. Keyin shu havola orqali shu login bilan kirasiz.</p>}
        <div className="mt-5 flex flex-col gap-3.5">
          <Field label="Login">
            <Input name="login" autoComplete="username" required className="h-12 text-[16px]" autoFocus />
          </Field>
          <Field label="Parol" hint={setup ? "Kamida 10 belgi" : undefined}>
            <Input name="password" type="password" autoComplete={setup ? "new-password" : "current-password"} required className="h-12 text-[16px]" />
          </Field>
          {setup && (
            <Field label="Parolni takrorlang">
              <Input name="password2" type="password" autoComplete="new-password" required className="h-12 text-[16px]" />
            </Field>
          )}
          {state?.error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-[13.5px] font-semibold text-rose">{state.error}</p>}
          <Button size="lg" className="mt-1 h-13" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />} {setup ? "Yaratish va kirish" : "Kirish"}
          </Button>
        </div>
      </form>
    </div>
  );
}
