"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { login, signup, type AuthState } from "@/app/actions/auth";
import { Button } from "./ui/button";
import { Field, Input } from "./ui/field";
import { TelegramLogin } from "./telegram-login";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  const f = state?.fields ?? {};

  return (
    <form action={action} className="flex flex-col gap-4">
      <TelegramLogin next={next} />
      <div className="flex items-center gap-3 text-[13px] text-faint">
        <span className="h-px flex-1 bg-line" /> yoki telefon va parol bilan <span className="h-px flex-1 bg-line" />
      </div>
      <input type="hidden" name="next" value={next ?? ""} />
      {mode === "signup" && (
        <Field label="Ism va familiya">
          <Input name="fullName" placeholder="Aziz Karimov" defaultValue={f.fullName} autoComplete="name" required />
        </Field>
      )}
      <Field label="Telefon raqam">
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-muted tnum sm:text-[15px]">+998</span>
          <Input name="phone" inputMode="tel" placeholder="90 123 45 67" defaultValue={f.phone} autoComplete="tel-national" className="pl-[58px] tnum" required />
        </div>
      </Field>
      <Field label="Parol" hint={mode === "signup" ? "Kamida 6 ta belgi" : undefined}>
        <Input name="password" type="password" placeholder="••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} required />
      </Field>

      {state?.error && (
        <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose">
          {state.error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
        {pending && <Loader2 className="animate-spin" />}
        {mode === "login" ? "Kirish" : "Ro‘yxatdan o‘tish"}
      </Button>

      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            Hisobingiz yo‘qmi?{" "}
            <Link href={`/royxatdan-otish${next ? `?next=${next}` : ""}`} className="font-semibold text-brand hover:underline">
              Ro‘yxatdan o‘ting
            </Link>
          </>
        ) : (
          <>
            Hisobingiz bormi?{" "}
            <Link href={`/kirish${next ? `?next=${next}` : ""}`} className="font-semibold text-brand hover:underline">
              Kirish
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
