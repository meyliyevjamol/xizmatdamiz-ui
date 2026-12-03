"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* One observer for every <Reveal> on the page. */
let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();
function watch(el: Element, onIn: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    onIn();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        callbacks.get(e.target)?.();
        callbacks.delete(e.target);
        observer?.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  callbacks.set(el, onIn);
  observer.observe(el);
  return () => {
    callbacks.delete(el);
    observer?.unobserve(el);
  };
}

/** Fades and slides its content in the first time it scrolls into view. `delay` (ms) staggers siblings. */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    return watch(ref.current, () => setShown(true));
  }, []);
  return (
    <Tag ref={ref} data-in={shown} className={cn("reveal", className)} style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}>
      {children}
    </Tag>
  );
}

/**
 * 3D tilt that follows the mouse, with a moving highlight. Touch and pen input are ignored,
 * so on phones it is just a normal block. Put the visual (card, image) inside.
 */
export function Tilt({
  children,
  className,
  max = 9,
  scale = 1.03,
  glare = true,
}: {
  children: ReactNode;
  className?: string;
  /** largest rotation, in degrees */
  max?: number;
  scale?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.dataset.active = "true";
      el.style.setProperty("--rx", `${((0.5 - y) * max * 2).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((x - 0.5) * max * 2).toFixed(2)}deg`);
      el.style.setProperty("--ts", String(scale));
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    });
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.dataset.active = "false";
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--ts", "1");
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <div className="tilt-scene">
      <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn("tilt relative", className)}>
        {children}
        {glare && <span className="tilt-glare" aria-hidden />}
      </div>
    </div>
  );
}

/* One scroll listener for every <ScrollLinked>. */
const linked = new Set<HTMLElement>();
let queued = false;
function measure() {
  queued = false;
  const vh = window.innerHeight;
  for (const el of linked) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) continue;
    el.style.setProperty("--sp", Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))).toFixed(4));
  }
}
function requestMeasure() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(measure);
}
function link(el: HTMLElement) {
  if (!linked.size) {
    window.addEventListener("scroll", requestMeasure, { passive: true });
    window.addEventListener("resize", requestMeasure);
  }
  linked.add(el);
  requestMeasure();
  return () => {
    linked.delete(el);
    if (linked.size) return;
    window.removeEventListener("scroll", requestMeasure);
    window.removeEventListener("resize", requestMeasure);
  };
}

/**
 * Exposes how far the block has travelled through the screen as the CSS variable --sp:
 * 0 when its top reaches the bottom of the screen, 1 when its bottom leaves the top.
 * Styles read it for scroll-linked motion (.parallax-cols, the scale of a band, …). Off with reduced motion.
 */
export function ScrollLinked({ children, className, style, as: Tag = "div" }: { children: ReactNode; className?: string; style?: CSSProperties; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return link(ref.current);
  }, []);
  return (
    <Tag ref={ref} className={className} style={style}>
      {children}
    </Tag>
  );
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** A number that counts to its new value whenever it changes. Screen readers get the final value only. */
export function CountUp({ value, format = String, duration = 600, className }: { value: number; format?: (n: number) => string; duration?: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    // reduced motion: jump to the value on the next frame
    const length = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = length ? Math.min(1, (now - t0) / length) : 1;
      const v = start + (value - start) * easeOut(p);
      from.current = v;
      setShown(p === 1 ? value : v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return (
    <span className={className}>
      <span aria-hidden>{format(Math.round(shown))}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
