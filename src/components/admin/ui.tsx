import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Stat({ label, value, sub, href, tone }: { label: string; value: ReactNode; sub?: string; href?: string; tone?: string }) {
  const body = (
    <>
      <div className="text-[26px] font-extrabold leading-none tnum">{value}</div>
      <div className="mt-1.5 text-[12.5px] font-semibold text-ink-2">{label}</div>
      {sub && <div className="text-[11.5px] text-muted">{sub}</div>}
    </>
  );
  const cls = cn("rounded-2xl border border-line bg-surface p-4", tone);
  return href ? <Link href={href} className={cn(cls, "transition hover:shadow-soft")}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-line bg-surface", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 className="text-[15.5px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function when(d: Date | null | undefined) {
  if (!d) return "—";
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "hozirgina";
  if (s < 3600) return `${Math.floor(s / 60)} daq oldin`;
  if (s < 86_400) return `${Math.floor(s / 3600)} soat oldin`;
  if (s < 86_400 * 7) return `${Math.floor(s / 86_400)} kun oldin`;
  return d.toISOString().slice(0, 10).split("-").reverse().join(".");
}
