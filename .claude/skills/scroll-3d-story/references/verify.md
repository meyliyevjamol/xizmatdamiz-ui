# Checking the result in a browser

A scroll story has more states than any other section of a page: every chapter, every moment between two chapters, two directions, at least two layouts. Type-checking proves none of it.

## The trap: a hidden tab does not animate

Browsers stop or throttle `requestAnimationFrame` in a tab they consider hidden, and the story itself pauses on `document.hidden` (on purpose). Preview panes, headless browsers and background tabs often report `hidden === true` while you are taking screenshots of them. The symptom is a scene that never appears, or one frozen at an old position.

Before judging anything, check and, in an automated tab only, override it for the session:

```js
document.hidden   // true → the scene is paused
Object.defineProperty(document, "hidden", { get: () => false, configurable: true });
document.dispatchEvent(new Event("visibilitychange"));
```

Even then, frames can come slowly. After every scroll wait for the smoothing to settle (several seconds in a throttled tab) before the screenshot. Never "fix" the app because of this: the pause is correct behaviour.

## Scroll positions

Find the track once, then jump:

```js
const section = document.querySelector("main section");        // the story's <section>
const pinned = section.firstElementChild;
const start = scrollY + section.getBoundingClientRect().top - (parseFloat(getComputedStyle(pinned).top) || 0);
const step = (section.offsetHeight - pinned.offsetHeight) / (CHAPTERS - 1);
scrollTo(0, start + step * i);          // chapter i at rest
scrollTo(0, start + step * (i + 0.5));  // the middle of the move after it
```

## What to look at

For each of 1280×800 and 375×812 (set the viewport, reload so layout runs fresh):

1. **Every chapter at rest.** Is it a composed picture? Does anything touch or sit under the headline, the index, the numeral, the site header, the hint? Is every object fully inside the frame or clearly entering from outside it (never cut off by a few pixels)? Is light text over a light area, dark over dark?
2. **The middle of every move.** Objects passing through each other, a card clipping through an envelope, something crossing the text, a shadow that pops in or out.
3. **Backwards.** Scroll from the end to the start in steps: every frame must match the forward one. A difference means state leaked somewhere (a scratch pose, a flag).
4. **Chapter borders.** Scroll slowly across `start + step * i`: no jump in position, rotation or scale.
5. **Reload in the middle.** The right chapter's text and the right frame must come up without scrolling.
6. **After the story.** The next section starts cleanly and the scene stops rendering (no canvas left covering the page, CPU idle).
7. **The index.** Clicking a label scrolls to that chapter; the active label and the progress line follow.

Then the modes:

- **Reduced motion** (emulate `prefers-reduced-motion: reduce`): the scene shows one still per chapter and switches without travel; nothing bobs or falls.
- **No WebGL**: make `mountStory` throw once (or disable hardware acceleration) and check that the fallback appears and that all text and buttons work.
- **Keyboard**: Tab reaches only the active chapter's buttons and the index; a screen reader sees one `h1`.
- **Console**: no errors, no "too many active WebGL contexts" after navigating away and back a few times.

## Before saying it is done

Run the project's type-check, linter and production build. Report honestly which of the checks above were made at which sizes and which were not; "verified at desktop and phone, reduced motion not exercised" is a useful sentence, a bare "done" is not.
