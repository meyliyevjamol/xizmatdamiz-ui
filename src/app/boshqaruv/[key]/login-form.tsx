"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAdmin, setupAdmin, type AdminFormState } from "@/app/actions/admin-auth";
import { AuthShell } from "@/components/auth-shell";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function AdminLoginForm({ k, setup }: { k: string; setup: boolean }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>((setup ? setupAdmin : loginAdmin).bind(null, k), undefined);
  return (
    <AuthShell
      title={setup ? "Admin hisobini yarating" : "Kirish"}
      description={setup ? "Bir martalik: login va parolni o‘zingiz o‘ylab toping. Keyin shu havola orqali shu login bilan kirasiz." : "Boshqaruv paneli"}
    >
      <form action={action} className="flex flex-col gap-4">
        <Field label="Login">
          <Input name="login" autoComplete="username" required autoFocus />
        </Field>
        <Field label="Parol" hint={setup ? "Kamida 10 belgi" : undefined}>
          <Input name="password" type="password" autoComplete={setup ? "new-password" : "current-password"} required />
        </Field>
        {setup && (
          <Field label="Parolni takrorlang">
            <Input name="password2" type="password" autoComplete="new-password" required />
          </Field>
        )}

        {state?.error && (
          <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose">
            {state.error}
          </div>
        )}

        <Button size="lg" disabled={pending} className="mt-1 w-full">
          {pending && <Loader2 className="animate-spin" />}
          {setup ? "Yaratish va kirish" : "Kirish"}
        </Button>
      </form>
    </AuthShell>
  );
}
