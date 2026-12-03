import { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand mark: 8-point girih star (two rotated squares) in champagne gold on emerald. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f5a4f" />
          <stop offset="1" stopColor="#0f322c" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ecd29b" />
          <stop offset="1" stopColor="#b89352" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill={`url(#${id}b)`} />
      <g transform="translate(20 20)" fill="none" stroke={`url(#${id}g)`} strokeLinejoin="round">
        <rect x="-10" y="-10" width="20" height="20" rx="1.2" strokeWidth="1.5" />
        <rect x="-10" y="-10" width="20" height="20" rx="1.2" strokeWidth="1.5" transform="rotate(45)" />
        <circle r="6.2" strokeWidth="1" opacity="0.85" />
        <rect x="-3.4" y="-3.4" width="6.8" height="6.8" rx="0.6" strokeWidth="1" transform="rotate(45)" />
        <circle r="1.7" fill={`url(#${id}g)`} stroke="none" />
      </g>
    </svg>
  );
}

/** “Xizmatdamiz 24” wordmark — serif like the invitations, 24 in a gold seal. */
export function Wordmark({ light, size = "md" }: { light?: boolean; size?: "sm" | "md" }) {
  return (
    <span className={cn("flex items-center gap-1.5 font-display font-semibold leading-none tracking-[-0.01em]", size === "sm" ? "text-[22px]" : "text-[24px]", light ? "text-white" : "text-ink")}>
      Xizmatdamiz
      <span
        className="grid h-[20px] min-w-[26px] place-items-center rounded-full px-1.5 font-sans text-[11.5px] font-extrabold tracking-normal text-[#5c4520]"
        style={{ background: "linear-gradient(180deg,#f0d9a6,#c9a463)", boxShadow: "inset 0 0 0 1px rgb(255 255 255/.35)" }}
      >
        24
      </span>
    </span>
  );
}

export function Logo({ href = "/", className, light, sub = true }: { href?: string; className?: string; light?: boolean; sub?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col">
        <Wordmark light={light} />
        {sub && <span className={cn("mt-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase", light ? "text-white/60" : "text-muted")}>to‘y va taklifnoma</span>}
      </span>
    </Link>
  );
}
