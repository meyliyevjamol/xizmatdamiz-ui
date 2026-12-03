"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { StoryHandle } from "./story-scene";

export type StoryChapter = {
  /** short name for the index on the right */
  label: string;
  kicker: string;
  /** the headline, one entry per line */
  lines: string[];
  text: string;
  /** buttons and the like, under the text */
  extra?: ReactNode;
};

const stateOf = (i: number, active: number) => (i === active ? "active" : i < active ? "before" : "after");
/* a chapter that is not on screen waits below (still to come) or above (already seen) */
const fade = "transition-[opacity,transform] duration-500 ease-out group-data-[state=after]:translate-y-5 group-data-[state=after]:opacity-0 group-data-[state=before]:-translate-y-5 group-data-[state=before]:opacity-0";
const rise = "block transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-data-[state=after]:translate-y-[115%] group-data-[state=before]:-translate-y-[115%]";

/**
 * Scroll-driven story. The screen is pinned while the section's (tall) scroll track passes:
 * the 3D scene plays with the scroll position (see story-scene.ts) and the chapters' texts
 * replace each other in place. `fallback` stands in for the scene where WebGL is missing.
 */
export function ScrollStory({ chapters, cards, fallback }: { chapters: StoryChapter[]; cards: string[]; fallback: ReactNode }) {
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [scene, setScene] = useState<"loading" | "ready" | "failed">("loading");
  const [active, setActive] = useState(0);
  const last = chapters.length - 1;

  /** the scroll track: where it starts on the page and how long the pinned part lasts */
  const track = () => {
    const el = wrap.current;
    const pinned = stage.current;
    if (!el || !pinned) return null;
    const top = parseFloat(getComputedStyle(pinned).top) || 0;
    const r = el.getBoundingClientRect();
    return { start: window.scrollY + r.top - top, span: r.height - pinned.offsetHeight };
  };

  useEffect(() => {
    const el = wrap.current;
    const canvasHost = host.current;
    if (!el || !canvasHost) return;
    let handle: StoryHandle | null = null;
    let dead = false;
    let visible = true;

    const onScroll = () => {
      const t = track();
      if (!t) return;
      const p = t.span > 0 ? Math.min(1, Math.max(0, (window.scrollY - t.start) / t.span)) : 0;
      handle?.setProgress(p);
      if (bar.current) bar.current.style.transform = `scaleY(${p})`;
      setActive(Math.round(p * last));
    };
    // draw only while the story is on screen and the tab is in front
    const sync = () => handle?.setRunning(visible && !document.hidden);

    import("./story-scene")
      .then(({ mountStory }) => {
        if (dead) return;
        handle = mountStory(canvasHost, {
          cards,
          fontFamily: getComputedStyle(document.body).fontFamily,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onReady: () => setScene("ready"),
        });
        onScroll();
        sync();
      })
      .catch(() => {
        if (!dead) setScene("failed");
      });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(el);
    // a reload can restore the page in the middle of the story
    const first = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", sync);
    return () => {
      dead = true;
      cancelAnimationFrame(first);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", sync);
      handle?.dispose();
    };
  }, [cards, last]);

  const go = (i: number) => {
    const t = track();
    if (t) window.scrollTo({ top: t.start + (t.span * i) / last, behavior: "smooth" });
  };

  return (
    <section ref={wrap} className="relative" style={{ height: `calc(${chapters.length} * 100svh)` }}>
      <div ref={stage} className="sticky top-14 h-[calc(100svh-3.5rem)] overflow-hidden sm:top-16 sm:h-[calc(100svh-4rem)]">
        {/* the paper warms up as the story goes on; grain keeps the flat colour from looking digital */}
        <div aria-hidden className="absolute inset-0 hidden bg-kraft transition-opacity duration-1000 lg:block" style={{ opacity: 0.09 * Math.min(active, 3) }} />
        <div aria-hidden className="paper-grain absolute inset-0" />
        <div ref={host} aria-hidden className={cn("pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-1000", scene === "ready" && "opacity-100")} />
        {scene === "failed" && fallback}

        {/* the chapters share one spot: phones under the scene, wide screens on the left */}
        <div className="container-page relative flex h-full flex-col justify-end pb-6 lg:justify-center lg:pb-0">
          <div className="relative isolate grid animate-rise lg:w-[54%]">
            <span aria-hidden className="absolute -inset-x-4 -bottom-6 -top-14 -z-10 bg-linear-to-t from-cream from-75% to-cream/0 sm:-inset-x-6 lg:hidden" />
            {chapters.map((c, i) => {
              const Heading = i === 0 ? "h1" : "h2";
              return (
                <div key={c.label} data-state={stateOf(i, active)} inert={i !== active} className="group col-start-1 row-start-1 self-end lg:self-center">
                  <p className={cn("flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-clay", fade)}>
                    <span className="text-ink/40 tnum lg:hidden">
                      0{i + 1}/0{chapters.length}
                    </span>
                    {c.kicker}
                  </p>
                  <Heading className="mt-3 font-display text-4xl font-extrabold uppercase lining-nums leading-[0.94] tracking-tight sm:text-6xl lg:mt-5 xl:text-7xl">
                    {c.lines.map((line, n) => (
                      // each line rises out from behind its own edge
                      <span key={line} className="-mb-[0.06em] block overflow-hidden pb-[0.06em]">
                        <span className={rise} style={{ transitionDelay: `${n * 70}ms` }}>
                          {line}
                        </span>
                      </span>
                    ))}
                  </Heading>
                  <p className={cn("mt-3 max-w-md text-[15px] leading-relaxed text-ink-2 delay-100 sm:text-lg lg:mt-6", fade)}>{c.text}</p>
                  {c.extra && <div className={cn("mt-5 delay-150 lg:mt-8", fade)}>{c.extra}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* wide screens: the chapter number, the index, the hint */}
        <div aria-hidden className="absolute right-6 top-6 hidden font-display text-7xl font-extrabold lining-nums leading-none tracking-tight lg:grid xl:right-10 xl:top-8">
          {chapters.map((c, i) => (
            <span key={c.label} data-state={stateOf(i, active)} className="group col-start-1 row-start-1 overflow-hidden">
              <span className={rise}>0{i + 1}</span>
            </span>
          ))}
        </div>
        <nav aria-label="Hikoya bo‘limlari" className="absolute right-6 top-1/2 hidden -translate-y-1/2 lg:block xl:right-10">
          <ol className="relative border-r border-ink/15 py-1 pr-4">
            {chapters.map((c, i) => (
              <li key={c.label}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={cn("flex w-full items-center justify-end gap-2.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors duration-300", i === active ? "text-ink" : "text-ink/35 hover:text-ink/70")}
                >
                  <span className="tnum">0{i + 1}</span>
                  {c.label}
                </button>
              </li>
            ))}
            <span ref={bar} aria-hidden className="absolute -right-px top-0 h-full w-px origin-top scale-y-0 bg-ink" />
          </ol>
        </nav>
        <div aria-hidden className={cn("container-page absolute inset-x-0 bottom-6 hidden transition-opacity duration-500 lg:block", active > 0 && "opacity-0")}>
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">
            <span className="relative h-8 w-px overflow-hidden bg-ink/15">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-drip bg-ink" />
            </span>
            Pastga aylantiring
          </p>
        </div>
      </div>
    </section>
  );
}
