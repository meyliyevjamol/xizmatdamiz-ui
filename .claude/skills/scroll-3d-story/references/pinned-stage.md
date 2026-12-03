# The pinned stage

Contents: [How the pin works](#how-the-pin-works) · [React component](#react-component) · [CSS it needs](#css-it-needs) · [Using it](#using-it) · [Without React](#without-react) · [Frames instead of 3D](#frames-instead-of-3d)

## How the pin works

```
<section>           height: chapters × 100svh            ← the scroll track
  <div sticky>      top: header height, height: 100svh − header height
     canvas host, text overlay, numeral, index, hint
  </div>
</section>
```

`position: sticky` does the pinning; there is no JavaScript holding the page and nothing to fight the browser's own scrolling. Progress is plain arithmetic:

```
start = page offset of the section − sticky top
span  = section height − pinned height
p     = clamp((scrollY − start) / span, 0, 1)
active chapter = round(p × (chapters − 1))
```

Two consequences worth knowing: `sticky` stops working if any ancestor has `overflow: hidden/auto` (use `overflow: clip` on ancestors that must clip); and `svh` units keep the stage from jumping when a phone's address bar collapses, which `vh` does not.

One screen of scroll per chapter is the right pace for 4–6 chapters. Much less and a flick of the wheel skips a chapter; much more and the reader waits for the page.

## React component

React 19 and Tailwind v4 (`inert` as a boolean attribute, `bg-linear-to-t`). The colour utilities (`stone-*`, `amber-800`) and `font-serif` are stand-ins: replace them with the project's tokens and display face. If the scene needs more options (image URLs, a font family), add props and pass them through `mountStory`.

```tsx
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StoryHandle } from "./story-scene";

export type StoryChapter = {
  /** short name for the index on the right */
  label: string;
  kicker: string;
  /** the headline, one entry per line: every line rises from behind its own edge */
  lines: string[];
  text: string;
  /** buttons and the like, under the text */
  extra?: ReactNode;
};

const two = (n: number) => String(n).padStart(2, "0");
const stateOf = (i: number, active: number) => (i === active ? "active" : i < active ? "before" : "after");
/* a chapter that is not on screen waits below (still to come) or above (already seen) */
const fade = "transition-[opacity,transform] duration-500 ease-out group-data-[state=after]:translate-y-5 group-data-[state=after]:opacity-0 group-data-[state=before]:-translate-y-5 group-data-[state=before]:opacity-0";
const rise = "block transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-data-[state=after]:translate-y-[115%] group-data-[state=before]:-translate-y-[115%]";

/**
 * The screen is pinned while the section's tall scroll track passes: the scene plays with the scroll position
 * and the chapters' texts replace each other in place. `top` is the height of a sticky site header (CSS length).
 * `fallback` stands in for the scene where WebGL is missing.
 */
export function ScrollStory({ chapters, fallback, top = "0px", navLabel, hint }: { chapters: StoryChapter[]; fallback: ReactNode; top?: string; navLabel: string; hint: string }) {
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
    const offset = parseFloat(getComputedStyle(pinned).top) || 0;
    const r = el.getBoundingClientRect();
    return { start: window.scrollY + r.top - offset, span: r.height - pinned.offsetHeight };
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
      setActive(Math.round(p * last)); // React skips the render when the chapter has not changed
    };
    // draw only while the story is on screen and the tab is in front
    const sync = () => handle?.setRunning(visible && !document.hidden);

    // three.js stays out of the page's first bundle
    import("./story-scene")
      .then(({ mountStory }) => {
        if (dead) return;
        handle = mountStory(canvasHost, {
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
  }, [last]);

  const go = (i: number) => {
    const t = track();
    if (t) window.scrollTo({ top: t.start + (t.span * i) / last, behavior: "smooth" });
  };

  return (
    <section ref={wrap} className="relative" style={{ height: `calc(${chapters.length} * 100svh)` }}>
      <div ref={stage} className="sticky overflow-hidden" style={{ top, height: `calc(100svh - ${top})` }}>
        {/* grain keeps a flat page colour from looking digital */}
        <div aria-hidden className="paper-grain absolute inset-0" />
        <div ref={host} aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${scene === "ready" ? "opacity-100" : "opacity-0"}`} />
        {scene === "failed" && fallback}

        {/* the chapters share one grid cell: phones under the scene, wide screens on the left */}
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-6 sm:px-6 lg:justify-center lg:pb-0">
          <div className="relative isolate grid lg:w-[54%]">
            {/* phones: the text stands on the page colour, which fades out towards the scene above it */}
            <span aria-hidden className="absolute -inset-x-4 -bottom-6 -top-14 -z-10 bg-linear-to-t from-stone-50 from-75% to-stone-50/0 sm:-inset-x-6 lg:hidden" />
            {chapters.map((c, i) => {
              const Heading = i === 0 ? "h1" : "h2";
              return (
                <div key={c.label} data-state={stateOf(i, active)} inert={i !== active} className="group col-start-1 row-start-1 self-end lg:self-center">
                  <p className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-amber-800 ${fade}`}>
                    <span className="tabular-nums text-stone-400 lg:hidden">
                      {two(i + 1)}/{two(chapters.length)}
                    </span>
                    {c.kicker}
                  </p>
                  <Heading className="mt-3 font-serif text-4xl font-extrabold uppercase lining-nums leading-[0.94] tracking-tight sm:text-6xl lg:mt-5 xl:text-7xl">
                    {c.lines.map((line, n) => (
                      // the mask; the padding keeps descenders from being cut
                      <span key={line} className="-mb-[0.06em] block overflow-hidden pb-[0.06em]">
                        <span className={rise} style={{ transitionDelay: `${n * 70}ms` }}>
                          {line}
                        </span>
                      </span>
                    ))}
                  </Heading>
                  <p className={`mt-3 max-w-md text-[15px] leading-relaxed text-stone-600 delay-100 sm:text-lg lg:mt-6 ${fade}`}>{c.text}</p>
                  {c.extra && <div className={`mt-5 delay-150 lg:mt-8 ${fade}`}>{c.extra}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* wide screens: the chapter number, the index, the hint */}
        <div aria-hidden className="absolute right-6 top-6 hidden font-serif text-7xl font-extrabold lining-nums leading-none tracking-tight lg:grid xl:right-10 xl:top-8">
          {chapters.map((c, i) => (
            <span key={c.label} data-state={stateOf(i, active)} className="group col-start-1 row-start-1 overflow-hidden">
              <span className={rise}>{two(i + 1)}</span>
            </span>
          ))}
        </div>
        <nav aria-label={navLabel} className="absolute right-6 top-1/2 hidden -translate-y-1/2 lg:block xl:right-10">
          <ol className="relative border-r border-stone-900/15 py-1 pr-4">
            {chapters.map((c, i) => (
              <li key={c.label}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={`flex w-full items-center justify-end gap-2.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${i === active ? "text-stone-900" : "text-stone-900/35 hover:text-stone-900/70"}`}
                >
                  <span className="tabular-nums">{two(i + 1)}</span>
                  {c.label}
                </button>
              </li>
            ))}
            {/* how far the story has been scrolled, drawn over the index's own line */}
            <span ref={bar} aria-hidden className="absolute -right-px top-0 h-full w-px origin-top scale-y-0 bg-stone-900" />
          </ol>
        </nav>
        <div aria-hidden className={`absolute bottom-6 left-6 hidden transition-opacity duration-500 lg:block ${active > 0 ? "opacity-0" : ""}`}>
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-stone-900/50">
            <span className="relative h-8 w-px overflow-hidden bg-stone-900/15">
              <span className="story-drip absolute inset-x-0 top-0 h-1/2 bg-stone-900" />
            </span>
            {hint}
          </p>
        </div>
      </div>
    </section>
  );
}
```

Notes:

- `setActive` runs on every scroll event but React drops the update when the number has not changed, so the component re-renders only at chapter borders. The progress bar and the scene are updated directly, outside React.
- The first measurement is deferred by one frame (`requestAnimationFrame(onScroll)`): layout must be final, and calling a state setter synchronously inside an effect is flagged by the React hooks lint rules.
- Do not put an entrance animation with `animation-fill-mode: both` on an element that is also moved by the `data-state` transforms; the animation's final transform wins over the state styles. Animate a wrapper instead.
- A slow background change across the story (the paper warming up, a tint) is one absolutely positioned layer with `opacity` bound to `active` and a long transition.

## CSS it needs

```css
/* film grain over the page colour; multiply keeps it invisible on white and soft on tints */
.paper-grain {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.25 0 0 0 0 0.15 0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: 0.16;
  mix-blend-mode: multiply;
  pointer-events: none;
}

/* the scroll hint: a short line that keeps falling down its track */
.story-drip { animation: story-drip 1.8s cubic-bezier(0.6, 0, 0.4, 1) infinite; }
@keyframes story-drip {
  from { transform: translateY(-100%); }
  to { transform: translateY(200%); }
}

@media (prefers-reduced-motion: reduce) {
  .story-drip { animation: none; }
}
```

The chapter transitions are short opacity and transform changes on text; with reduced motion they may stay, or be cut with `motion-reduce:transition-none` on `fade` and `rise` if the project removes all motion.

## Using it

```tsx
const chapters: StoryChapter[] = [
  { label: "Invitation", kicker: "Free · no sign-up", lines: ["Your wedding", "invitation", "in 2 minutes."], text: "…", extra: <StartButton /> },
  { label: "Write", kicker: "Step one", lines: ["Names, date,", "place."], text: "…" },
  // …
  { label: "The day", kicker: "The rest is a party", lines: ["The happy day", "is near."], text: "…", extra: <StartButton /> },
];

<ScrollStory chapters={chapters} top="4rem" navLabel="Story chapters" hint="Scroll" fallback={<StaticHero />} />
```

Define `chapters` outside the component or memoise anything in the effect's dependency list; a new array of scene options on every render would tear the scene down and rebuild it.

The section after the story should start with the same background colour the story ends on, or with a deliberate change; a tint that the story built up gradually and that ends in a hard line reads as a bug.

## Without React

The same thing in plain DOM code: stack the chapters in one grid cell in the markup, then

```ts
const section = document.querySelector<HTMLElement>("#story")!;
const pinned = section.querySelector<HTMLElement>(".pinned")!;
const items = [...section.querySelectorAll<HTMLElement>("[data-chapter]")];
const last = items.length - 1;
const handle = mountStory(section.querySelector<HTMLElement>(".scene")!, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, onReady() {} });

function onScroll() {
  const top = parseFloat(getComputedStyle(pinned).top) || 0;
  const r = section.getBoundingClientRect();
  const span = r.height - pinned.offsetHeight;
  const p = span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 0;
  handle.setProgress(p);
  const active = Math.round(p * last);
  items.forEach((el, i) => {
    el.dataset.state = i === active ? "active" : i < active ? "before" : "after";
    el.inert = i !== active;
  });
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
new IntersectionObserver(([e]) => handle.setRunning(e.isIntersecting && !document.hidden)).observe(section);
onScroll();
```

with CSS keyed on `[data-state="before"]` / `[data-state="after"]` for the transitions.

## Frames instead of 3D

Reference sites with photoreal objects (molten gold, liquid, cloth) usually do not render anything live: they scrub a pre-rendered shot. If the user has such a shot, keep the pinned stage exactly as it is and swap the scene module for a frame player with the same handle:

```ts
import type { StoryHandle } from "./story-scene";

/**
 * The same handle as the 3D scene, for a story that was rendered beforehand:
 * `frames` are the stills of one continuous shot, in order (WebP or AVIF, 100–200 of them).
 */
export function mountSequence(host: HTMLElement, opts: { frames: string[]; reducedMotion: boolean; moves: number; onReady: () => void }): StoryHandle {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d context");

  const images = opts.frames.map((src) => {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    return img;
  });
  const usable = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

  let target = 0;
  let current = 0;
  let shown = -1;
  let raf = 0;
  let last = 0;
  let ready = false;
  let dead = false;

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(host.clientWidth * dpr);
    canvas.height = Math.round(host.clientHeight * dpr);
    shown = -1;
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();

  function draw(index: number) {
    // a frame that has not arrived yet: the nearest earlier one stands in for it
    let i = index;
    while (i > 0 && !usable(images[i])) i--;
    const img = images[i];
    if (!usable(img) || i === shown) return;
    const k = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight); // cover
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    ctx!.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    shown = i;
    if (!ready) {
      ready = true;
      opts.onReady();
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (opts.reducedMotion) current = Math.round(target * opts.moves) / opts.moves;
    else current += (target - current) * (1 - Math.exp(-dt * 9));
    draw(Math.round(current * (images.length - 1)));
  }

  return {
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
    },
    setRunning(on) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (on && !dead) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const img of images) img.src = "";
      canvas.remove();
    },
  };
}
```

- Use an image sequence, not `<video>` with `currentTime`: seeking a normally encoded video is slow and uneven, because most frames depend on earlier ones.
- 100–200 frames, WebP or AVIF, at most about 1600 px wide; serve a smaller set to phones. Name the frames so the list can be generated (`/story/0001.webp` …).
- The shot must rest at the chapters: equal numbers of frames per move, with the object holding still at each border.
- The background of the frames has to match the page colour exactly, or be the full-bleed backdrop of the stage on purpose.
- Without such an asset, do not fake photorealism with stock video. A real-time scene of well-chosen simple objects looks more deliberate than a mismatched clip.
