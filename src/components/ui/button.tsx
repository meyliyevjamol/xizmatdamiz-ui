import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-[1.1em] [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_2px_8px_-2px_rgb(23_70_62/0.5)] hover:bg-brand-600",
  secondary: "bg-surface text-ink border border-line shadow-soft hover:border-faint/60 hover:bg-paper",
  outline: "border border-line text-ink hover:bg-surface",
  ghost: "text-ink-2 hover:bg-line-2 hover:text-ink",
  gold: "bg-gold text-white shadow-[0_2px_10px_-2px_rgb(179_134_62/0.55)] hover:bg-gold-600",
  danger: "text-rose hover:bg-rose-50",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-4 text-sm",
  lg: "h-13 px-6 text-[15px]",
  icon: "size-9 text-sm",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
