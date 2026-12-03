---
name: scroll-3d-story
description: Build a pinned, scroll-driven 3D story section for a web page — the "one object transforms chapter by chapter while you scroll" format of award-style landing pages (full-screen pinned stage, three.js scene scrubbed by the scroll position, a giant headline that swaps per chapter, chapter index, big numeral, scroll hint). Use this skill whenever the user asks for scroll animation, scrollytelling, a 3D hero or 3D models on a landing or home page, parallax storytelling, "Apple-style" / "Awwwards-style" / motionsites-style scroll effects, a pinned section, or shows a reference site where an object opens, assembles, moves or turns as the page scrolls — also when it is said in other words or languages ("scroll animatsiya", "3D model qo'sh", "скролл-анимация", "shu saytdagidek animatsiya"). Use it too when an existing scroll story needs a new chapter or model, or has to be fixed (jumps at chapter borders, jank, broken phone layout). Not for plain fade-in-on-scroll reveals alone, and not for a free-orbit product viewer.
---

# Scroll-driven 3D story

## What you are building

One screen stays pinned while a tall scroll track passes behind it. The scroll position, not a clock, plays a 3D scene: one arrangement of objects is transformed chapter by chapter. Over the scene, the text of the current chapter replaces the previous one in place. When the track ends the page scrolls on as a normal page.

```
┌──────────────────────────────────────────────────────────┐
│ KICKER · TRACKED CAPS                                 03 │  ← chapter numeral
│                                                          │
│ GIANT SERIF            ┌───────────────┐      01 ORE   │ │
│ HEADLINE,              │  the object,  │      02 MELT  │ │  ← index, the line fills
│ TWO LINES.             │  transformed  │      03 CAST  ┃ │    with the scroll
│                        │  per chapter  │      04 WEAR  │ │
│ One or two sentences.  └───────────────┘                 │
│ [ Button ]                                               │
│ │ SCROLL                                                 │  ← hint, first chapter only
└──────────────────────────────────────────────────────────┘
        section height = chapters × 100svh, the box above is `position: sticky`
```

Why this format works: the reader's own hand moves the story, so it never runs ahead of them or behind; one object keeps their eye in one place; and the text never has to compete with motion, because both arrive at rest together at every chapter.

## Before any code: write the storyboard

Decide these first, in words. Changing them after the keyframes exist is expensive.

1. **The subject.** What physical thing stands for the product? An invitation service gets an envelope, a card, rings; a coffee roaster gets a bean, a bag, a cup. If nothing from the product's world comes to mind, a 3D story is the wrong tool: abstract blobs and torus knots read as a template, and the user asked for a design, not a tech demo.
2. **4–6 chapters.** For each: one sentence of what the objects do, a headline of 2–4 words per line, one or two sentences of text. Fewer than four feels like a hero with a trick; more than six and people stop scrolling.
3. **Chapter 1 is the page's hero.** Its resting frame is what most visitors see and all some will ever see: it needs the product's promise, the main button and a composed picture, with no scrolling required.
4. **The last chapter is the payoff.** Large, simple, calm (the two rings meet; the product stands alone), and it repeats the main button.
5. **Each move has one idea.** "The envelope opens and the card comes out" is one idea. "The envelope opens while the rings fly off and the phone arrives" is three, and the eye follows none.

Put the storyboard in a comment at the top of the scene file; it is the specification of `update()`.

If the user has a rendered video or frame sequence of the story instead of wanting real-time 3D, everything here still applies except the scene module: see "Frames instead of 3D" in `references/pinned-stage.md`.

## Architecture: two files, one narrow interface

```
scroll-story.tsx   the pinned stage: scroll track, text overlay, index; measures progress 0 → 1
story-scene.ts     plain TypeScript + three.js, no framework:
                   mountStory(host, opts) → { setProgress(p), setRunning(on), dispose() }
```

The scene module knows nothing about React or the DOM around it; the component knows nothing about three.js. That split is what keeps three.js out of the first bundle (the component loads the scene with a dynamic `import()`), lets the page work when WebGL fails, and makes the scene reusable in any framework.

Start from the two templates rather than from an empty file; they carry a dozen decisions that are easy to get wrong:

- `references/scene-engine.md` — the scene skeleton (renderer, light, shadow-catching table, layout, loop, disposal) and how to write moves.
- `references/pinned-stage.md` — the React component, its CSS, a framework-free version of the scroll maths, and the frame-sequence variant.
- `references/models.md` — recipes for building objects from code: paper, cards with image faces, hinged flaps, metal rings, plants, a phone with a drawn screen, instanced particles.
- `references/verify.md` — how to check the result in a browser, including the traps of automated browsers.

## The one rule: the scene is a function of the scroll position

```ts
function update(t: number, time: number) { /* place every object for story position t */ }
```

`t` runs from 0 to the number of moves; chapter `i` rests at `t = i`. Every frame, every object is placed from `t` alone. There are no timelines, no "play this when the section enters", no state that remembers what already happened.

This is the property that makes everything else free: scrolling backwards plays the story backwards, a reload in the middle of the page restores the right frame, reduced motion is "round `t` to the nearest chapter", and you can screenshot any moment by scrolling to it. Animations that are *triggered* at a scroll position break on all four counts, which is why they feel cheap when someone scrolls fast or changes direction.

`time` is for idle life only (a slow bob, a breeze, falling petals). It is always small, always added on top, and multiplied by a window so that it fades in when an object comes to rest and out before it travels again.

The scroll position is followed softly, not copied: `current += (target − current) × (1 − e^(−7·dt))`. A mouse wheel moves the page in steps; the scene should not.

## Writing the moves

Keyframes are **poses** (position, rotation, scale) that an object holds at rest; `update()` blends between them with eased windows:

```ts
const seg = (t, a, b) => smooth(clamp01((t - a) / (b - a)));   // 0 → 1 while t goes a → b

if (t <= 1) mix(E, envA, envB, seg(t, 0.45, 1));               // move 1
else        mix(E, envB, envC, seg(t, 1, 1.7));                // move 2
apply(envelope, E);
```

Rules that keep it from falling apart:

- **Compose the resting frames first.** Place everything for `t = 0, 1, 2 …` and look at each as a photograph (use the index buttons to jump). Only then tune what happens in between. A story with good stills and plain moves looks finished; the reverse does not.
- **Rest at the chapters.** Keep windows inside a move (`i + 0.05 … i + 0.95`). The headline swaps when the scroll passes the half-way point, so the objects should be clearly on their way by then and settled by the end.
- **Stagger inside a move.** The flap opens over `0.06–0.42`, the card slides out over `0.28–0.66`, then lifts over `0.6–1`. Overlapping windows read as one gesture; simultaneous ones read as a slideshow.
- **Hand over on the same pose.** When a branch ends on `envB`, the next one starts on `envB`. Any other value is a visible jump at the chapter border.
- **Ride, don't re-parent.** When a card must sit in an envelope, then in the air, then on a phone screen, keep it a child of the stage and compute its pose with `compose(out, parentPose, localPose)`. Moving an object between parents mid-story is where jumps and wrong scales come from.
- **Reset scratch poses.** Temporary poses are reused across frames. Set every field you read (`local.p.set(…); local.q.identity();`), otherwise an object inherits whatever the previous frame's last user left there — a bug that shows up as "it is slightly rotated, but only after scrolling to chapter 3 and back".
- **Hide what has left.** `obj.visible = t < 1.75`. Toggle while the object is outside the frame or covered; it saves draw calls and stops stray shadows.
- **Turn with the scroll for the finale.** `rotationY = idleSpin × window + max(0, t − 3) × 2.6` gives the reader a direct, physical grip on the object.

## The look

A scene that looks like a styled photograph of real things, sitting on the page rather than in a box:

- **Transparent canvas, invisible table.** `alpha: true`, and a large plane with `ShadowMaterial` behind the objects. The page's own background colour is the backdrop, so the scene has no edges and the text can overlap it.
- **Light that keeps colours true.** One hemisphere light (≈1.55) plus one shadow-casting directional light (≈1.95) from the upper left. Together they put about π of light on a surface that faces the camera, which is what makes a Lambert material show an image texture in its real colours. Brighter washes artwork out; darker turns paper grey.
- **Soft shadows.** `PCFShadowMap` with `shadow.radius` 3–4 and a 2048 map (1024 on touch devices). With this type `radius` softens the edge (`PCFSoftShadowMap` ignores it); hard shadows are what makes WebGL look like WebGL.
- **Reflections only where they belong.** Build an environment map once (`RoomEnvironment` through `PMREMGenerator`) and set it as `envMap` on metal, glass and wax materials. As `scene.environment` it would light the paper as well and flatten it.
- **Long lens.** FOV about 32° from 11–12 units away. A wide lens distorts objects near the edges and makes a flat-lay look like a video game.
- **Matte for matter, standard for shine.** `MeshLambertMaterial` for paper, card, plants (cheap and predictable); `MeshStandardMaterial` for gold, wax, a phone body.
- **Grain on the page.** A faint SVG-noise overlay (`.paper-grain`) removes the digital flatness of a single background colour and ties scene and page together.

## Layout and responsive

The canvas fills the pinned stage; a `stage` group inside the scene is moved and scaled as one. `layout()` works in world units visible at the table (`vh = 2·DIST·tan(FOV/2)`, `vw = vh·aspect`):

- **Wide (≥ 1024 px):** scene anchored right of centre (`x ≈ vw × 0.18`), text in the left 54 %, index at the right edge.
- **Narrow:** scene in the upper half (`y ≈ vh × 0.21`), text at the bottom on a veil that fades from the page colour to transparent, index and numeral hidden (the kicker shows `02/05` instead).

Keyframes that depend on room (how far a fan spreads, how big the finale is) take their numbers from variables that `layout()` sets. Check every chapter at 1280×800 and 375×812: an arrangement that fits one almost never fits the other untouched, and the usual victims are objects sliding under the index, a dark object behind light text, and an empty band on phones once the first chapter's long text is gone.

## The text overlay

- Real text in the DOM, never in the canvas: `h1` for chapter 1, `h2` for the rest. All chapters are stacked in one grid cell and switched with `data-state="active|before|after"`; the inactive ones get `inert` so they are skipped by keyboard and screen readers.
- Headline: the display face, heavy, capitals, tight leading (≈0.94), very large (`text-4xl` on phones to `text-7xl`). Each line sits in its own `overflow: hidden` mask and rises from below it (leaves upward), 70 ms apart.
- Kicker in small tracked capitals in the accent colour; one or two sentences of body text; buttons only on the first and last chapter.
- Numerals: ask the font for lining figures (`lining-nums`). Many serifs default to old-style figures, and "01" then looks like lowercase letters.
- The index is a `nav` of buttons that scroll to a chapter (`aria-current="step"` on the active one); its border doubles as the progress line.
- The scroll hint belongs to chapter 1 and fades as soon as the story starts. Put it bottom-left, clear of the scene.

## Performance and lifecycle

These are part of the feature, not polish; a story that drains a phone's battery or leaks a WebGL context is a broken one.

- Cap the pixel ratio (2 on desktop, 1.5 on touch).
- Draw only while it can be seen: an `IntersectionObserver` on the section plus `visibilitychange` call `setRunning(false)`.
- Give the renderer its own canvas, appended to the host, and on dispose call `renderer.dispose()`, `forceContextLoss()` and remove the canvas. React strict mode mounts effects twice, and a canvas whose context was lost cannot get a new one.
- Collect every geometry, material and texture as it is created (`keep()`), and dispose them all.
- Repeated small things (petals, sparks) are one `InstancedMesh`.
- No model files unless the user supplies them: objects built from code load instantly and weigh nothing. See `references/models.md`.

## Accessibility and fallbacks

- **No scroll-jacking.** Native scrolling only: no wheel listeners that prevent default, no forced snapping. The story is a function of where the page is; how the reader gets there is theirs.
- **Reduced motion:** snap `t` to the nearest chapter, drop idle motion and pointer parallax, render only when something changes. The story is still complete: five stills with their texts.
- **No WebGL:** `mountStory` throws, the component catches it and shows a static `fallback` (an image or a CSS-built version of chapter 1). The texts and buttons never depended on the scene.
- The canvas host is `aria-hidden` and `pointer-events-none`.

## Verify

Do not report the story as done from a type-check. Open it, visit every chapter and the middle of every move at desktop and phone sizes, scroll backwards, reload mid-story. `references/verify.md` has the procedure and the scroll positions to use; read it before the first screenshot, because an automated browser tab often reports itself hidden, which pauses the scene and makes it look broken when it is not.

## What usually goes wrong

| Symptom | Cause and fix |
| --- | --- |
| Object jumps when passing a chapter | Two branches of a move do not share the pose at the border. Use the same constant on both sides. |
| Something is slightly rotated or scaled only after scrolling around | A scratch pose was not fully reset before use. |
| Image textures look washed out or grey | Light total is off (aim for about π on camera-facing surfaces), or the texture's `colorSpace` is not sRGB. |
| Scene never appears after a hot reload, or only in production | Canvas reused after a lost context. Create the canvas in `mountStory`, remove it in `dispose`. |
| Headline swaps while the object is still in its old state | Windows start too late in the move; begin the main motion by `i + 0.1`. |
| An object slides under the index or behind the text | Arrangement composed for one viewport only; move that keyframe's values into `layout()`. |
| Phone: empty band between scene and text after chapter 1 | Later chapters have less text; lower the stage a little after the first move. |
| Phone: scene hidden by a solid block | The veil under the text must fade to transparent towards the scene, not be an opaque panel. |
| Jerky on mouse wheels | The scene copies the scroll position; follow it with the exponential smoothing instead. |
| Laptop fans spin on an idle page | The loop keeps drawing off-screen or in a background tab. |
