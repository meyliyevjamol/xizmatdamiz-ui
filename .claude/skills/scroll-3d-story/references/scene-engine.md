# The scene module

Contents: [The skeleton](#the-skeleton) · [Poses](#poses) · [Patterns for moves](#patterns-for-moves) · [Layout](#layout) · [Pointer parallax](#pointer-parallax) · [Loading images and fonts](#loading-images-and-fonts)

## The skeleton

Copy this as `story-scene.ts`, replace the placeholder model and the three keyframes, and grow it from there. It is complete and type-checks as it stands (three.js r170, strict TypeScript): one gold ring that lifts, turns with the scroll and leaves. Everything outside the "models", "keyframes" and `update()` blocks is machinery you should rarely need to touch.

```ts
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * STORYBOARD — keep this comment true, it is the spec of update().
 *   chapter 1   the object rests on the table
 *   move 1      it lifts towards the viewer and turns to show its face
 *   move 2      it turns with the scroll (one full turn)
 *   move 3      it leaves to the lower right
 */

export type StoryHandle = {
  setProgress: (p: number) => void;
  setRunning: (on: boolean) => void;
  dispose: () => void;
};
export type StoryOptions = { reducedMotion: boolean; onReady: () => void };

const MOVES = 3; // chapters − 1
const FOV = 32;
const DIST = 11.5;

type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number };
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
/** eased 0 → 1 while t goes a → b */
const seg = (t: number, a: number, b: number) => smooth(clamp01((t - a) / (b - a)));

function pose(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1): Pose {
  return { p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s };
}
function mix(out: Pose, a: Pose, b: Pose, u: number) {
  out.p.lerpVectors(a.p, b.p, u);
  out.q.slerpQuaternions(a.q, b.q, u);
  out.s = a.s + (b.s - a.s) * u;
}
/** out = local placed inside parent (an object that rides on another one without being its child) */
export function compose(out: Pose, parent: Pose, local: Pose) {
  out.p.copy(local.p).multiplyScalar(parent.s).applyQuaternion(parent.q).add(parent.p);
  out.q.copy(parent.q).multiply(local.q);
  out.s = parent.s * local.s;
}
function apply(o: THREE.Object3D, a: Pose) {
  o.position.copy(a.p);
  o.quaternion.copy(a.q);
  o.scale.setScalar(a.s);
}

/** Builds the scene inside `host` (which sets the size). Throws if WebGL is not available. */
export function mountStory(host: HTMLElement, opts: StoryOptions): StoryHandle {
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    bin.push(x);
    return x;
  };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  let dead = false;

  // its own canvas: a canvas whose context was lost (React strict mode mounts twice) cannot be reused
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // shadow.radius softens the edge here; PCFSoftShadowMap ignores it
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 40);
  camera.position.set(0, 0, DIST);

  // hemisphere + sun add up to about π on a surface that faces the camera,
  // so a Lambert material shows its texture in its true colours
  scene.add(new THREE.HemisphereLight(0xffffff, 0xeadfce, 1.55));
  const sun = new THREE.DirectionalLight(0xfff3e2, 1.95);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  sun.shadow.radius = coarse ? 2.5 : 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(sun, sun.target);

  // the table: invisible, only catches shadows, so the page colour shows through the canvas
  const table = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, 40)), keep(new THREE.ShadowMaterial({ color: 0x4d3a26, opacity: 0.2 })));
  table.position.z = -0.12;
  table.receiveShadow = true;
  scene.add(table);

  // reflections for metal, glass, wax: set as envMap on those materials only
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = keep(pmrem.fromScene(room, 0.04).texture);
  room.dispose();
  pmrem.dispose();

  // everything that tells the story lives in `stage`; layout() moves and scales it as one
  const stage = new THREE.Group();
  scene.add(stage);

  /* ── models ── */
  const hero = new THREE.Mesh(
    keep(new THREE.TorusGeometry(0.9, 0.13, 24, 120)),
    keep(new THREE.MeshStandardMaterial({ color: 0xe6b866, metalness: 1, roughness: 0.17, envMap, envMapIntensity: 1.4 })),
  );
  hero.castShadow = true;
  stage.add(hero);

  /* ── keyframes: where things are at the chapters; update() blends between them ── */
  const rest = pose(0, 0, 0.14, 0, 0, 0.2, 1);
  const shown = pose(0, 0.2, 2, 0.5, 0.3, 0, 1.4);
  const gone = pose(4, -4.5, 0.4, 0.2, 2, 1, 0.9);
  const H = pose(0, 0, 0);
  const euler = new THREE.Euler();
  const turn = new THREE.Quaternion();

  /** A pure function of (t, time): t = 0 … MOVES, one unit per move; time = seconds of idle motion. */
  function update(t: number, time: number) {
    if (t <= 2) mix(H, rest, shown, seg(t, 0.1, 0.9));
    else mix(H, shown, gone, seg(t, 2.1, 2.9));
    // scroll turns it (move 2), time keeps it alive while it is shown
    const shownNow = seg(t, 0.7, 1) * (1 - seg(t, 2.1, 2.5));
    H.q.multiply(turn.setFromEuler(euler.set(0, seg(t, 1, 2) * Math.PI * 2 + Math.sin(time * 0.6) * 0.12 * shownNow, 0)));
    H.p.y += Math.sin(time * 1.1) * 0.04 * shownNow;
    hero.visible = t < 2.95;
    apply(hero, H);
  }

  /* ── size: wide screens put the scene on the right half, narrow ones above the text ── */
  function layout() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const vh = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // world units visible at z = 0
    const vw = vh * camera.aspect;
    const wide = w >= 1024;
    const need = 4.7; // how wide the arrangement is, in world units
    const scale = wide ? Math.min(1, (vw * 0.5) / need) : Math.min(vw / 3.9, (vh * 0.5) / 3.9);
    const ax = wide ? vw * 0.18 : 0;
    const ay = wide ? -0.1 : vh * 0.21;
    stage.position.set(ax, ay, 0);
    stage.scale.setScalar(scale);
    sun.position.set(ax - 3, ay + 4.5, 10);
    sun.target.position.set(ax, ay, 0);
    sun.target.updateMatrixWorld();
    dirty = true;
  }
  let dirty = true;
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();

  /* ── loop ── */
  let target = 0;
  let current = 0;
  let time = 0;
  let last = 0;
  let raf = 0;
  let ready = false;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (opts.reducedMotion) {
      // no travel and no idle motion: show the nearest chapter's finished state, draw only on change
      const snap = Math.round(target * MOVES) / MOVES;
      if (snap === current && !dirty && ready) return;
      current = snap;
    } else {
      time += dt;
      current += (target - current) * (1 - Math.exp(-dt * 7)); // the scroll leads, the scene follows softly
      if (Math.abs(target - current) < 0.0004) current = target;
    }
    update(current * MOVES, time);
    renderer.render(scene, camera);
    dirty = false;
    if (!ready) {
      ready = true;
      opts.onReady();
    }
  }

  return {
    setProgress(p) {
      target = clamp01(p);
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
      for (const x of bin) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
```

Why the pieces are the way they are:

- **`keep()`** registers anything with a `dispose()` at the moment it is created. Disposal lists written afterwards always miss something.
- **Own canvas.** `mountStory` creates the canvas and `dispose` removes it. React strict mode runs effects twice; a canvas whose context was force-lost cannot be given a new one, so a canvas owned by JSX breaks on the second mount.
- **`stage` group.** The story is authored once, in the stage's own coordinates, around the origin. `layout()` decides where on the screen that origin is and how big a unit is.
- **`dirty`.** With reduced motion nothing moves between chapters, so the loop renders only when the chapter, the size or a late texture changed.
- **`onReady` after the first rendered frame.** The component fades the canvas in on it, so there is no flash of an empty or half-loaded scene.
- **Throwing is fine.** `new WebGLRenderer` throws where WebGL is unavailable; the component turns that into the static fallback.

## Poses

```ts
type Pose = { p: Vector3; q: Quaternion; s: number };
pose(x, y, z, rx, ry, rz, s)      // a keyframe, written once, outside update()
mix(out, a, b, u)                 // out = a → b at u (lerp, slerp, lerp)
compose(out, parent, local)       // out = local placed inside parent
apply(object, pose)
```

Rotation is blended as a quaternion so that an object turning from "flat on the table" to "facing the viewer, tilted" takes the short way without wobbling. Keyframes are created once; `update()` allocates nothing (scratch poses, one `Euler`, one `Quaternion`, a couple of vectors are declared next to the keyframes).

Name keyframes after the object and the stop: `envA`, `envB`, `envC`; `phoneA` (off-screen below), `phoneB` (shown), `phoneC` (gone). The off-screen stops matter as much as the visible ones: where something comes from and leaves to is half of how a move reads.

## Patterns for moves

All of these are from a five-chapter story (envelope → invitation → fan of designs → phone → rings); `t` is in moves.

**A chain of stops**

```ts
if (t <= 1) mix(E, envA, envB, seg(t, 0.45, 1));
else mix(E, envB, envC, seg(t, 1, 1.7));
apply(envelope, E);
envelope.visible = t < 1.75;
```

**A part that turns on a hinge** (a flap, a lid, a door): put the part in a group whose origin is on the hinge line, and drive one angle.

```ts
flap.rotation.x = -Math.PI * 0.985 * seg(t, 0.06, 0.42);   // a little short of 180° so it never lies in the same plane as the back
```

**Riding on another object, then leaving it**

```ts
// inside the envelope, sliding out of the pocket
local.p.set(0, -0.02 + 2.87 * seg(t, 0.28, 0.66), 0.015);
local.q.identity();                       // scratch poses are shared: reset what you read
compose(inEnvelope, E, local);            // E is the envelope's pose this frame
// … then free: from wherever the envelope has carried it to its own stop
mix(C, inEnvelope, present, seg(t, 0.6, 1));
```

Later the same card lands on a phone screen: `compose(F, P, slotLocal); mix(C, fanC, F, seg(t, 2.25, 2.9));` where `P` is the phone's pose and `slotLocal` the spot in the chat, in the phone's coordinates. The card follows the phone exactly, including when the phone leaves, and was never its child.

**A fan around a far pivot** (cards, photos, swatches)

```ts
const spread = seg(t, 1.2, 1.85) * (1 - seg(t, 2.08, 2.5));     // opens in move 2, closes in move 3
for (const { m, k } of fan) {                                    // k = ±1, ±2, ±3
  m.visible = spread > 0.002;
  if (!m.visible) continue;
  const a = k * 0.135 * spread;
  local.p.set(radius * Math.sin(a), radius * (Math.cos(a) - 1), -0.06 * Math.abs(k) - 0.01);
  local.q.setFromEuler(euler.set(0, -a * 0.5, -a));
  compose(F, C, local);                                          // around the centre card's pose
  apply(m, F);
}
```

The pivot sits `radius` below the centre card, so the cards open like a hand of playing cards; each layer is a little further back so they never z-fight.

**Along a path, facing forward** (a paper plane, an arrow, a bee)

```ts
const u = seg(t, 2.3, 2.95);
const away = seg(t, 3.05, 3.6);
flight.getPoint(u, point);                 // QuadraticBezierCurve3 from outside the frame to its hover spot
flight.getTangent(u, ahead);
point.addScaledVector(ahead, away * 7);    // next move: carry on along the tangent, out of the frame
ahead.add(point);
plane.position.copy(point);
plane.lookAt(stage.localToWorld(ahead));   // lookAt takes world coordinates
plane.rotateZ(0.2 - 0.7 * (1 - u));        // banks into the turn
```

**Scroll-driven turn on top of a pose**

```ts
R.q.multiply(spin.setFromEuler(euler.set(0, time * 0.45 * seg(t, 2.6, 3) + Math.max(0, t - 3) * 2.6, 0)));
```

**Idle life, windowed**

```ts
C.p.y += Math.sin(time * 1.2) * 0.04 * seg(t, 0.8, 1) * (1 - seg(t, 2.3, 2.8));   // bobs only while it is presented
```

**Background that gets out of the way.** Decorative groups (flowers, props) drift a little outwards when the centre needs room and back when it does not: one `drift` value per move, applied to each group's position. They frame every chapter differently without ever being the subject.

**Particles that respect the scroll.** Wrap positions with a modulo and add a term in `t`, so scrolling carries them with the page:

```ts
const y = ((((b.y - time * b.speed + t * 1.1 + 4.6) % 9.2) + 9.2) % 9.2) - 4.6;
```

## Layout

`layout()` is the only place that knows about pixels. It computes how many world units are visible at the table and sets, for the current shape of the host:

- the stage's anchor and scale (the arrangement's width in units, `need`, against the room it has);
- the light's position and target, so shadows fall the same way wherever the stage is;
- every keyframe number that depends on room: `fanScale`, `fanX`, `ringScale`, `present.s`, how far the stage is lowered after the first chapter on phones. Mutating a keyframe's `.s` or a `let` that `update()` reads is fine; they are layout parameters, not story state.

Shadows: the directional light's shadow camera must cover the whole arrangement at its largest (±7 units here). If shadows are cut off at the edge of a move, that box is too small; if they are blurry-blocky, it is too large for the map size.

## Pointer parallax

Optional, desktop only, off with reduced motion: the whole stage leans a few degrees towards the mouse. It makes the scene feel like an object rather than a picture.

```ts
const onPointer = (e: PointerEvent) => {
  if (e.pointerType !== "mouse") return;
  px = (e.clientX / window.innerWidth) * 2 - 1;
  py = (e.clientY / window.innerHeight) * 2 - 1;
};
window.addEventListener("pointermove", onPointer, { passive: true });   // remove it in dispose()
// in frame(), not reduced motion:
stage.rotation.y += (px * 0.07 - stage.rotation.y) * Math.min(1, dt * 4);
stage.rotation.x += (py * 0.05 - stage.rotation.x) * Math.min(1, dt * 4);
```

## Loading images and fonts

- Image faces load after the first frame. Give the material a plain colour close to the image's background, then swap the texture in and set `dirty = true`. Check `dead` in the callback and dispose a texture that arrives after `dispose()`.
- Set `texture.colorSpace = THREE.SRGBColorSpace` and `anisotropy = renderer.capabilities.getMaxAnisotropy()`; cards are seen at glancing angles and blur without it.
- Text drawn into a canvas texture (a phone screen, a label) uses a web font that may not be ready: draw once immediately, and again on `document.fonts.ready`.
- Pass page-level facts in through options (`fontFamily` from `getComputedStyle(document.body)`, image URLs, `reducedMotion`); the scene module should not query the page.
