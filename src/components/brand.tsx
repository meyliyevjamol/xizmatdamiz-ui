import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand mark: 8-point girih star (two rotated squares), white line on the brand green. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#0b5d4b" />
      <g transform="translate(20 20)" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round">
        <rect x="-9.5" y="-9.5" width="19" height="19" rx="1" />
        <rect x="-9.5" y="-9.5" width="19" height="19" rx="1" transform="rotate(45)" />
        <circle r="2.4" fill="#fff" stroke="none" />
      </g>
    </svg>
  );
}

/** “Xizmatdamiz24” wordmark. */
export function Wordmark({ light, size = "md" }: { light?: boolean; size?: "sm" | "md" }) {
  return (
    <span className={cn("font-bold leading-none tracking-tight", size === "sm" ? "text-base" : "text-lg", light ? "text-white" : "text-ink")}>
      Xizmatdamiz<span className={light ? "text-white/60" : "text-brand"}>24</span>
    </span>
  );
}

export function Logo({ href = "/", className, light }: { href?: string; className?: string; light?: boolean }) {
  return (
    <Link href={href} className={cn("flex shrink-0 items-center gap-2", className)} aria-label="Xizmatdamiz24 — bosh sahifa">
      <LogoMark />
      <Wordmark light={light} />
    </Link>
  );
}
