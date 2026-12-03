# Building the objects from code

Contents: [Why from code](#why-from-code) · [Helpers](#helpers) · [Paper and card](#paper-and-card) · [A hinged flap, two-sided](#a-hinged-flap-two-sided) · [Wax seal, stamped shapes](#wax-seal-stamped-shapes) · [Metal rings and a gem](#metal-rings-and-a-gem) · [Plants](#plants) · [A phone with a drawn screen](#a-phone-with-a-drawn-screen) · [Folded paper](#folded-paper) · [Many small things](#many-small-things) · [Choosing what to model](#choosing-what-to-model)

## Why from code

A story's objects are usually simple, man-made things: paper, boxes, rings, screens, bottles. Built from three.js primitives, shapes and a few generated textures they load with the script, need no pipeline, match the page's palette exactly and can be changed in a line. Reach for a model file (glTF) only when the user provides one or the subject is organic and specific (a face, a shoe); then load it inside `mountStory`, add its geometries and materials to `keep()`, and the rest of this skill is unchanged.

Model at real proportions in scene units (an A5 card is 2 × 2.84, an envelope a little larger), flat in the XY plane, facing +Z (the camera). Thin things get a few hundredths of thickness and sit at slightly different `z` so that they cast shadows on each other and never z-fight.

## Helpers

Inside `mountStory`, next to `keep()`:

```ts
const lambert = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) => keep(new THREE.MeshLambertMaterial({ color, ...extra }));
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], cast = true, receive = false) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = receive;
  return o;
};
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => {
  o.position.set(x, y, z);
  return o;
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
```

At module level (a seeded random generator, flat shapes, leaves, lumpy spheres, a paper texture):

```ts
/** small seeded generator, so the arrangement is the same on every visit */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function polygon(points: [number, number][]) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A leaf or petal growing along +y from the origin (length 1): folded along the midrib, curled along its length. */
function leafGeometry(width: number, fold: number, curl: number, sharp: number) {
  const rows = 8;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const y = i / rows;
    const w = Math.sin(Math.PI * Math.pow(y, sharp)) * width * 0.5;
    const z = curl * y * y;
    pos.push(-w, y, z + w * fold, 0, y, z, w, y, z + w * fold);
    if (i < rows) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A sphere with an uneven surface (dried flower heads). */
function lumpyGeometry(detail: number, amount: number, rand: () => number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute("position");
  const seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    // the same point appears once per face: keep its copies together
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) {
      k = 1 + (rand() - 0.5) * amount;
      seen.set(key, k);
    }
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function paperTexture(base: string, grain: number, rand: () => number) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = rand() < 0.5 ? `rgba(255,250,240,${rand() * grain})` : `rgba(96,66,36,${rand() * grain})`;
      g.fillRect(rand() * size, rand() * size, 1, 1);
    }
    g.lineWidth = 0.6;
    for (let i = 0; i < 260; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const a = rand() * Math.PI;
      const l = 4 + rand() * 12;
      g.strokeStyle = rand() < 0.5 ? `rgba(255,250,240,${rand() * grain * 1.6})` : `rgba(110,78,44,${rand() * grain * 1.6})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
```

Use the seeded `rng` for every "random" choice in a model. The arrangement is then identical on every visit and every screenshot, which is what lets you compose it.

## Paper and card

```ts
const kraftTex = keep(paperTexture("#d9b88f", 0.085, rand));          // base colour, grain strength
const kraft = lambert(0xffffff, { map: kraftTex, side: THREE.DoubleSide });

// a card with a printed face: a thin box with six materials (four edges, front, back)
const cardGeo = keep(new THREE.BoxGeometry(2, 2.84, 0.012));
const front = lambert("#f8f3ea");                                      // stands in until the image arrives
new THREE.TextureLoader().load(url, (t) => {
  if (dead) return t.dispose();
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  front.map = keep(t);
  front.color.set(0xffffff);
  front.needsUpdate = true;
  dirty = true;
});
const card = mesh(cardGeo, [edge, edge, edge, edge, front, back], true, true);
```

Flat panels of any outline: `new THREE.ShapeGeometry(polygon([[x, y], …]))`. An envelope is five of them: a back panel, two side flaps and a bottom flap a few hundredths in front of it (leaving a V-shaped pocket), and the top flap.

## A hinged flap, two-sided

```ts
const flap = at(new THREE.Group(), 0, hh, 0);                          // the group's origin is the hinge: the top edge
const flapGeo = keep(new THREE.ShapeGeometry(polygon([[-hw, 0], [0, -FLAP], [hw, 0]])));
flap.add(at(mesh(flapGeo, keep(new THREE.MeshLambertMaterial({ map: kraftTex })), true, true), 0, 0, 0.04));
flap.add(at(mesh(flapGeo, keep(new THREE.MeshLambertMaterial({ map: liningTex, side: THREE.BackSide })), false, true), 0, 0, 0.04));
// in update(): flap.rotation.x = -Math.PI * 0.985 * seg(t, 0.06, 0.42);
```

Two meshes on one geometry, front-side and back-side, give a different outside and inside (kraft and a printed lining). Anything attached to the flap (a seal) is its child and turns with it.

## Wax seal, stamped shapes

A short cylinder whose rim is pushed in and out by a few sine waves stops looking like a primitive; a small extruded shape on top is the stamp.

```ts
const sealGeo = keep(new THREE.CylinderGeometry(0.2, 0.225, 0.05, 48, 1));
sealGeo.rotateX(Math.PI / 2);
const p = sealGeo.getAttribute("position");
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i), y = p.getY(i);
  if (Math.hypot(x, y) < 0.05) continue;                               // keep the centre of the caps
  const a = Math.atan2(y, x);
  const k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7 + 2) + 0.02 * Math.sin(a * 11);
  p.setXY(i, x * k, y * k);
}
sealGeo.computeVertexNormals();

const heart = new THREE.Shape();
heart.moveTo(0, -0.5);
heart.bezierCurveTo(-1.1, 0.2, -0.5, 1, 0, 0.42);
heart.bezierCurveTo(0.5, 1, 1.1, 0.2, 0, -0.5);
const heartGeo = keep(new THREE.ExtrudeGeometry(heart, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }));

const wax = keep(new THREE.MeshStandardMaterial({ color: 0x0b5d4b, roughness: 0.36, metalness: 0.05, envMap, envMapIntensity: 0.9 }));
```

## Metal rings and a gem

```ts
const gold = keep(new THREE.MeshStandardMaterial({ color: 0xe6b866, roughness: 0.17, metalness: 1, envMap, envMapIntensity: 1.4 }));
const ringA = mesh(keep(new THREE.TorusGeometry(0.36, 0.05, 20, 96)), gold);
const ringB = mesh(keep(new THREE.TorusGeometry(0.3, 0.043, 20, 96)), gold);
const gem = mesh(
  keep(new THREE.OctahedronGeometry(0.082)),
  keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0.3, envMap, envMapIntensity: 2.2, flatShading: true })),
);
ringB.add(at(gem, 0, 0.37, 0));
```

Metal is nothing without something to reflect: it needs the environment map, and it needs to *move* (a slow turn) so the highlights travel. A static gold torus looks like yellow plastic. Two rings can lean on each other (one tilted about 35° against the other) or be linked like a chain (the second turned about 80° around X and offset by roughly one radius); blending between those two local poses is a move in itself.

## Plants

Stems are tubes along a curve, leaves are placed along the same curve from its tangent:

```ts
const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0.02), v3(bend * len * 0.5, len * 0.35, 0.06), v3(-bend * len * 0.3, len * 0.7, 0.1), v3(bend * len * 0.35, len, 0.12)]);
g.add(mesh(keep(new THREE.TubeGeometry(curve, 28, 0.017, 5)), stemGreen));
for (let i = 0; i < pairs; i++) {
  const u = 0.16 + (0.84 * i) / (pairs - 1);
  const p = curve.getPoint(u);
  const tg = curve.getTangent(u);
  const along = Math.atan2(tg.y, tg.x) - Math.PI / 2;
  const size = (0.46 - 0.26 * u) * (0.85 + rand() * 0.3);                       // smaller towards the tip
  for (const side of i === pairs - 1 ? [0] : [1, -1]) {
    const m = mesh(roundLeaf, sage[Math.floor(rand() * sage.length)]);
    m.rotation.order = "ZXY";                                                   // lift the tip first, then turn in the plane of the table
    m.rotation.z = along + side * (0.95 + rand() * 0.4);
    m.rotation.x = 0.15 + rand() * 0.45;
    m.scale.setScalar(size);
    m.position.copy(p);
    g.add(m);
  }
}
```

- `leafGeometry(width, fold, curl, sharp)` covers round eucalyptus leaves (`0.78, 0.22, 0.12, 0.85`), pointed ones (`0.42, 0.3, -0.14, 0.7`) and petals (`0.82, 0.22, -0.16, 0.8`); five petals around a small sphere are a flower.
- Dried heads are `lumpyGeometry` scaled round ("buttons") or long ("grass tails") on thin stems that fan out from one point.
- Three close shades per material family, picked with the seeded generator, are what make a bunch look gathered rather than cloned.
- Arrange decoration in two bunches that enter from outside opposite corners of the frame, as a stylist would lay them for a photograph, and leave the centre to the subject. Each sprig gets a tiny `sin(time)` rotation for a breeze.

## A phone with a drawn screen

```ts
const bodyGeo = keep(new THREE.ExtrudeGeometry(roundedRect(1.52, 3.08, 0.23), { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 12 }));
bodyGeo.translate(0, 0, -0.045);
phone.add(mesh(bodyGeo, keep(new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: 0.32, metalness: 0.7, envMap }))));

const ui = document.createElement("canvas");
ui.width = SW * PX;                                                    // screen size in units × pixels per unit (400)
ui.height = SH * PX;
const uiTex = keep(new THREE.CanvasTexture(ui));
uiTex.colorSpace = THREE.SRGBColorSpace;
const paint = () => { drawScreen(ui, opts.fontFamily); uiTex.needsUpdate = true; dirty = true; };
paint();
void document.fonts?.ready.then(() => !dead && paint());              // the web font may arrive later

const screenGeo = keep(new THREE.ShapeGeometry(roundedRect(SW, SH, 0.18), 10));
const pos = screenGeo.getAttribute("position");
const uv = screenGeo.getAttribute("uv");
for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / SW + 0.5, pos.getY(i) / SH + 0.5);   // ShapeGeometry's UVs are raw coordinates
phone.add(at(mesh(screenGeo, keep(new THREE.MeshBasicMaterial({ map: uiTex })), false), 0, 0, 0.0715));
```

- The screen is `MeshBasicMaterial`: a display emits light, it is not lit by the scene.
- Draw the interface with 2D canvas calls in the product's real colours and wording (a chat with the product's bot, a file, a link). A generic "app screen" is filler.
- Leave an empty slot in the drawing where a 3D object will land (the card in the message bubble) and record its position and scale in screen units; that is the `slotLocal` pose used with `compose()`.

## Folded paper

A paper plane is four triangles; `computeVertexNormals` on non-indexed geometry gives it crisp folds.

```ts
const nose = [0, 0, 0.9], wingL = [-0.62, 0.1, -0.7], wingR = [0.62, 0.1, -0.7], inL = [-0.09, 0, -0.7], inR = [0.09, 0, -0.7], keel = [0, -0.26, -0.7];
planeGeo.setAttribute("position", new THREE.Float32BufferAttribute([nose, wingL, inL, nose, inR, wingR, nose, inL, keel, nose, keel, inR].flat(), 3));
planeGeo.computeVertexNormals();
const plane = mesh(planeGeo, lambert("#fffdf8", { side: THREE.DoubleSide }));
```

It points along +Z, which is what `Object3D.lookAt` aims at a target, so it flies nose-first along a curve.

## Many small things

```ts
const petals = new THREE.InstancedMesh(petalGeo, lambert(0xffffff, { side: THREE.DoubleSide }), COUNT);
petals.castShadow = true;
petals.frustumCulled = false;                                          // instances move outside the first bounding sphere
data.forEach((_, i) => petals.setColorAt(i, tint.set(shades[i % 3])));
// per frame: dummy.position / rotation / scale → dummy.updateMatrix() → petals.setMatrixAt(i, dummy.matrix)
petals.instanceMatrix.needsUpdate = true;
// dispose: petals.dispose() as well as its geometry and material
```

Twenty is plenty. Particles are seasoning: slow, few, in the page's own light tones.

## Choosing what to model

- One subject, two or three supporting objects, one family of decoration. Every extra object is another thing to keep out of the text's way in every chapter at every size.
- Prefer objects with a *state change* the scroll can drive: opens, unfolds, fills, links, lights up. A thing that only moves from left to right is not a chapter.
- Take colours from the page's palette (the seal in the brand colour, paper in the page's cream). The scene should look art-directed together with the typography, not dropped in.
