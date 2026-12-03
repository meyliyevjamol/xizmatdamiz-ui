import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn, formatNumber } from "@/lib/utils";

/** A block of number/label pairs: one bordered surface, hairlines between the cells. */
export function Stats({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4", className)}>{children}</div>;
}

/** One cell of <Stats>. `tone` is a text-colour class for the number (e.g. "text-warn" when it needs attention). */
export function Stat({ label, value, sub, href, tone }: { label: string; value: ReactNode; sub?: string; href?: string; tone?: string }) {
  const body = (
    <>
      <div className={cn("text-2xl font-bold leading-none tracking-tight tnum", tone)}>{typeof value === "number" ? formatNumber(value) : value}</div>
      <div className="mt-2 text-[13px] font-medium leading-snug text-ink-2">{label}</div>
      {sub && <div className="mt-0.5 text-xs leading-snug text-muted">{sub}</div>}
    </>
  );
  const cls = "block bg-surface px-4 py-4 sm:px-5";
  return href ? <Link href={href} className={cn(cls, "transition-colors hover:bg-paper")}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-line bg-surface", className)}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Desktop data table (put it inside a card and pair it with a stacked list for phones). */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("w-full text-sm", className)} {...props} />;
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return <th scope="col" className={cn("border-b border-line px-3 py-3 text-left align-bottom text-[13px] font-medium text-muted first:pl-5 last:pr-5", className)} {...props} />;
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("px-3 py-3 align-top first:pl-5 last:pr-5", className)} {...props} />;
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
