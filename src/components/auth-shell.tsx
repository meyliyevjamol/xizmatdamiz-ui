import type { ReactNode } from "react";
import { Logo } from "./brand";
import { InvitationCard } from "./invitation/card";
import { sampleCardData } from "./invitation/sample";

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-[40px] font-semibold leading-none tracking-tight">{title}</h1>
          <p className="mb-8 mt-3 text-[15px] text-muted">{description}</p>
          {children}
        </div>
        <p className="text-center text-xs text-faint">© {new Date().getFullYear()} Xizmatdamiz24</p>
      </div>
      <div className="relative hidden overflow-hidden bg-brand lg:block">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Cg fill='none' stroke='%23fff' stroke-width='1'%3E%3Crect x='16' y='16' width='24' height='24'/%3E%3Crect x='16' y='16' width='24' height='24' transform='rotate(45 28 28)'/%3E%3C/g%3E%3C/svg%3E\")",
          }}
        />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex h-full flex-col items-center justify-center gap-10 p-12">
          <div className="w-[300px] -rotate-3 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.5)]">
            <InvitationCard data={sampleCardData} template="naqsh" side="front" ratio={148 / 210} />
          </div>
          <div className="max-w-sm text-center">
            <p className="font-display text-[28px] font-medium leading-tight text-white">
              “Taklifnomadan to‘yxonagacha — hammasi bir joyda.”
            </p>
            <p className="mt-3 text-sm text-white/60">Taklifnoma, xarajatlar, mehmonlar va to‘yona</p>
          </div>
        </div>
      </div>
    </div>
  );
}
