import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The home page's 3D flat-lay, driven by scroll.
 *
 * Everything is modelled here from code (no model files): a kraft envelope with a wax seal, the invitation,
 * a fan of other designs, wedding rings, dried flowers and leaves, a phone and a paper plane.
 * `setProgress(0 → 1)` plays the story in four moves, one between each pair of chapters:
 *   1  the envelope opens and the invitation comes out
 *   2  the other designs fan out behind it
 *   3  the invitation lands in a chat on a phone, the paper plane arrives
 *   4  everything leaves and the two rings meet, large, in the middle
 */

export type StoryHandle = {
  setProgress: (p: number) => void;
  setRunning: (on: boolean) => void;
  dispose: () => void;
};

export type StoryOptions = {
  /** card faces, 600×852; the first one is the invitation that comes out of the envelope */
  cards: string[];
  /** CSS font-family for the text drawn on the phone screen */
  fontFamily: string;
  reducedMotion: boolean;
  onReady: () => void;
};

const MOVES = 4;
const FOV = 32;
const DIST = 11.5;
/* invitation (A5 proportions) and its envelope */
const CW = 2;
const CH = 2.84;
const EW = 2.34;
const EH = 3.1;
const DIP = 1.08; // how far the pocket's V drops below the top edge
const FLAP = 1.46;
/* phone screen: size in scene units, and texture pixels per unit */
const SW = 1.4;
const SH = 2.96;
const PX = 400;
/* where the invitation sits inside the chat bubble drawn by drawChat() */
const SLOT = { x: -0.21, y: 0.606, scale: 0.425 };

type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
/** eased 0 → 1 while t goes a → b */
const seg = (t: number, a: number, b: number) => smooth(clamp01((t - a) / (b - a)));
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function pose(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1): Pose {
  return { p: v3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s };
}
function mix(out: Pose, a: Pose, b: Pose, u: number) {
  out.p.lerpVectors(a.p, b.p, u);
  out.q.slerpQuaternions(a.q, b.q, u);
  out.s = a.s + (b.s - a.s) * u;
}
/** out = local placed inside parent */
function compose(out: Pose, parent: Pose, local: Pose) {
  out.p.copy(local.p).multiplyScalar(parent.s).applyQuaternion(parent.q).add(parent.p);
  out.q.copy(parent.q).multiply(local.q);
  out.s = parent.s * local.s;
}
function apply(o: THREE.Object3D, a: Pose) {
  o.position.copy(a.p);
  o.quaternion.copy(a.q);
  o.scale.setScalar(a.s);
}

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

/** The envelope's lining: sage paper with a small sprig print. */
function liningTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#8d9f84";
    g.fillRect(0, 0, size, size);
    g.strokeStyle = "rgba(240,244,232,0.5)";
    g.lineWidth = 1.6;
    g.lineCap = "round";
    const sprig = (x: number, y: number, r: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.beginPath();
      g.moveTo(0, 10);
      g.lineTo(0, -10);
      for (const s of [-1, 1]) {
        g.moveTo(0, 4);
        g.lineTo(s * 6, -1);
        g.moveTo(0, -3);
        g.lineTo(s * 5, -8);
      }
      g.stroke();
      g.restore();
    };
    sprig(32, 32, 0.5);
    sprig(96, 96, 0.5);
    sprig(96, 32, -0.5);
    sprig(32, 96, -0.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 2.2);
  return t;
}

/** The chat on the phone: the invitation (the 3D card lands on the empty slot), the PDF, the picture and the link. */
function drawChat(c: HTMLCanvasElement, font: string) {
  const g = c.getContext("2d");
  if (!g) return;
  const W = c.width;
  const H = c.height;
  const text = (s: string, x: number, y: number, size: number, weight: number, color: string) => {
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = color;
    g.fillText(s, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
    g.fill();
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  g.fillStyle = "#ece6da";
  g.fillRect(0, 0, W, H);

  // header
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, 84);
  g.fillStyle = "#e2dccf";
  g.fillRect(0, 84, W, 2);
  dot(48, 42, 24, "#0b5d4b");
  g.textAlign = "center";
  text("X", 48, 51, 24, 700, "#ffffff");
  g.textAlign = "left";
  text("Xizmatdamiz24", 86, 38, 24, 600, "#0d1110");
  text("bot", 86, 63, 17, 400, "#69716e");

  // the invitation
  box(18, 100, 356, 543, 24, "#ffffff");
  box(26, 108, 340, 483, 14, "#f3ede2");
  text("Taklifnomangiz tayyor", 34, 624, 21, 500, "#0d1110");

  // the files and the link
  const file = (y: number, tag: string, name: string, sub: string) => {
    box(18, y, 356, 84, 22, "#ffffff");
    box(28, y + 14, 56, 56, 14, "#eaf5f1");
    g.textAlign = "center";
    text(tag, 56, y + 48, 16, 700, "#0b5d4b");
    g.textAlign = "left";
    text(name, 98, y + 37, 21, 600, "#0d1110");
    text(sub, 98, y + 63, 16, 400, "#69716e");
  };
  file(655, "PDF", "taklifnoma.pdf", "Chop etish uchun");
  file(749, "PNG", "story.png", "Instagram story uchun");
  box(18, 845, 470, 84, 22, "#ffffff");
  text("xizmatdamiz24.uz/t/azizbek-madina", 34, 882, 20, 500, "#0b5d4b");
  text("Onlayn havola: xarita va “Kelaman” tugmasi", 34, 908, 16, 400, "#69716e");

  // message field
  g.fillStyle = "#ffffff";
  g.fillRect(0, H - 86, W, 86);
  box(18, H - 70, W - 104, 54, 27, "#f1eee7");
  text("Xabar", 42, H - 36, 19, 400, "#9ba29f");
  dot(W - 46, H - 43, 27, "#0b5d4b");
  g.strokeStyle = "#ffffff";
  g.lineWidth = 3.5;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(W - 46, H - 31);
  g.lineTo(W - 46, H - 55);
  g.moveTo(W - 56, H - 45);
  g.lineTo(W - 46, H - 55);
  g.lineTo(W - 36, H - 45);
  g.stroke();
}

/** Builds the scene inside `host` (which sets the size). Throws if WebGL is not available. */
export function mountStory(host: HTMLElement, opts: StoryOptions): StoryHandle {
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    bin.push(x);
    return x;
  };
  const rand = rng(11);
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  let dead = false;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 40);
  camera.position.set(0, 0, DIST);

  /* light: soft daylight from the upper left, like a window next to the table */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xeadfce, 1.55));
  const sun = new THREE.DirectionalLight(0xfff3e2, 1.95);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  sun.shadow.radius = coarse ? 2.5 : 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  const sc = sun.shadow.camera;
  sc.left = -7;
  sc.right = 7;
  sc.top = 7;
  sc.bottom = -7;
  sc.near = 1;
  sc.far = 30;
  scene.add(sun, sun.target);

  /* the table: invisible, only catches shadows, so the page colour shows through */
  const table = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, 40)), keep(new THREE.ShadowMaterial({ color: 0x4d3a26, opacity: 0.2 })));
  table.position.z = -0.12;
  table.receiveShadow = true;
  scene.add(table);

  /* reflections for metal, wax and glass */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = keep(pmrem.fromScene(room, 0.04).texture);
  room.dispose();
  pmrem.dispose();

  const stage = new THREE.Group();
  scene.add(stage);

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

  /* ── envelope ── */
  const kraftTex = keep(paperTexture("#d9b88f", 0.085, rand));
  const kraft = (tint: number) => lambert(new THREE.Color(tint, tint, tint), { map: kraftTex, side: THREE.DoubleSide });
  const lining = lambert(0xffffff, { map: keep(liningTexture()), side: THREE.DoubleSide });
  const hw = EW / 2;
  const hh = EH / 2;
  const notch = hh - DIP;
  const flat = (points: [number, number][]) => keep(new THREE.ShapeGeometry(polygon(points)));

  const envelope = new THREE.Group();
  envelope.add(mesh(flat([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]), lining, true, true));
  const sideFlap = kraft(0.955);
  envelope.add(at(mesh(flat([[-hw, hh], [-hw, -hh], [0.03, notch]]), sideFlap, true, true), 0, 0, 0.03));
  envelope.add(at(mesh(flat([[hw, hh], [-0.03, notch], [hw, -hh]]), sideFlap, true, true), 0, 0, 0.03));
  envelope.add(at(mesh(flat([[-hw, -hh], [hw, -hh], [0, notch + 0.18]]), kraft(1), true, true), 0, 0, 0.034));

  // the top flap turns on the back panel's top edge; kraft outside, lining inside
  const flap = at(new THREE.Group(), 0, hh, 0);
  const flapGeo = flat([[-hw, 0], [0, -FLAP], [hw, 0]]);
  flap.add(at(mesh(flapGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff, map: kraftTex })), true, true), 0, 0, 0.04));
  flap.add(at(mesh(flapGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff, map: lining.map, side: THREE.BackSide })), false, true), 0, 0, 0.04));

  // wax seal with a heart
  const wax = keep(new THREE.MeshStandardMaterial({ color: 0x0b5d4b, roughness: 0.36, metalness: 0.05, envMap, envMapIntensity: 0.9 }));
  const sealGeo = keep(new THREE.CylinderGeometry(0.2, 0.225, 0.05, 48, 1));
  sealGeo.rotateX(Math.PI / 2);
  {
    const p = sealGeo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      if (Math.hypot(x, y) < 0.05) continue;
      const a = Math.atan2(y, x);
      const k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7 + 2) + 0.02 * Math.sin(a * 11);
      p.setXY(i, x * k, y * k);
    }
    sealGeo.computeVertexNormals();
  }
  const seal = at(new THREE.Group(), 0, -FLAP + 0.3, 0.066);
  seal.add(mesh(sealGeo, wax));
  seal.add(at(mesh(keep(new THREE.TorusGeometry(0.135, 0.012, 8, 48)), wax, false), 0, 0, 0.026));
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.5);
  heart.bezierCurveTo(-1.1, 0.2, -0.5, 1, 0, 0.42);
  heart.bezierCurveTo(0.5, 1, 1.1, 0.2, 0, -0.5);
  const heartGeo = keep(new THREE.ExtrudeGeometry(heart, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }));
  const heartMesh = at(mesh(heartGeo, wax, false), 0, -0.012, 0.022);
  heartMesh.scale.setScalar(0.1);
  seal.add(heartMesh);
  flap.add(seal);
  envelope.add(flap);
  stage.add(envelope);

  /* ── cards ── */
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const cardGeo = keep(new THREE.BoxGeometry(CW, CH, 0.012));
  const cardEdge = lambert("#ebe3d5");
  const cardBack = lambert("#f6f0e4");
  let dirty = true;
  const makeCard = (url: string) => {
    const front = lambert("#f8f3ea");
    loader.load(url, (t) => {
      if (dead) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      front.map = keep(t);
      front.color.set(0xffffff);
      front.needsUpdate = true;
      dirty = true;
    });
    return mesh(cardGeo, [cardEdge, cardEdge, cardEdge, cardEdge, front, cardBack], true, true);
  };
  const card = makeCard(opts.cards[0]);
  stage.add(card);
  // the fan: pairs around the invitation, −3 … +3 without 0
  const fan = opts.cards.slice(1, 7).map((url, i) => {
    const k = i % 2 ? (i + 1) / 2 : -(i + 2) / 2;
    const m = makeCard(url);
    m.visible = false;
    stage.add(m);
    return { m, k };
  });

  /* ── rings ── */
  const gold = keep(new THREE.MeshStandardMaterial({ color: 0xe6b866, roughness: 0.17, metalness: 1, envMap, envMapIntensity: 1.4 }));
  const rings = new THREE.Group();
  rings.add(at(mesh(keep(new THREE.TorusGeometry(0.36, 0.05, 20, 96)), gold), 0, 0, 0.05));
  const ringB = mesh(keep(new THREE.TorusGeometry(0.3, 0.043, 20, 96)), gold);
  const gem = at(mesh(keep(new THREE.OctahedronGeometry(0.082)), keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0.3, envMap, envMapIntensity: 2.2, flatShading: true }))), 0, 0.37, 0);
  ringB.add(gem);
  rings.add(ringB);
  stage.add(rings);

  /* ── dried flowers and leaves ── */
  const sage = [lambert("#8fa085", { side: THREE.DoubleSide }), lambert("#a4b297", { side: THREE.DoubleSide }), lambert("#7c9075", { side: THREE.DoubleSide })];
  const stemGreen = lambert("#8a9478");
  const stemDry = lambert("#a48d66");
  const ballMats = [lambert("#8b6849"), lambert("#a98560"), lambert("#c6a479")];
  const tailMats = [lambert("#ecdfc9"), lambert("#e2cfb1")];
  const petalMats = [lambert("#fbf5e8", { side: THREE.DoubleSide }), lambert("#f5e4d8", { side: THREE.DoubleSide })];
  const pollen = lambert("#d3a044");
  const roundLeaf = keep(leafGeometry(0.78, 0.22, 0.12, 0.85));
  const sharpLeaf = keep(leafGeometry(0.42, 0.3, -0.14, 0.7));
  const petalGeo = keep(leafGeometry(0.82, 0.22, -0.16, 0.8));
  const ballGeo = keep(lumpyGeometry(2, 0.16, rand));
  const tailGeo = keep(lumpyGeometry(2, 0.34, rand));
  const pollenGeo = keep(new THREE.SphereGeometry(1, 12, 10));
  const stem = (points: THREE.Vector3[], radius: number, mat: THREE.Material) => mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 26, radius, 5)), mat);
  const leaf = (geo: THREE.BufferGeometry, mat: THREE.Material, p: THREE.Vector3, turn: number, lift: number, size: number) => {
    const m = mesh(geo, mat);
    m.rotation.order = "ZXY"; // lift the tip first, then turn in the plane of the table
    m.rotation.z = turn;
    m.rotation.x = lift;
    m.scale.setScalar(size);
    m.position.copy(p);
    return m;
  };

  const sprigs: { g: THREE.Group; turn: number; phase: number }[] = [];
  const sprig = (parent: THREE.Group, g: THREE.Group, turn: number, z: number) => {
    g.rotation.z = turn;
    g.position.z = z;
    parent.add(g);
    sprigs.push({ g, turn, phase: rand() * 6.28 });
  };

  const eucalyptus = (len: number, pairs: number) => {
    const g = new THREE.Group();
    const bend = (rand() - 0.5) * 0.5;
    const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0.02), v3(bend * len * 0.5, len * 0.35, 0.06), v3(-bend * len * 0.3, len * 0.7, 0.1), v3(bend * len * 0.35, len, 0.12)]);
    g.add(mesh(keep(new THREE.TubeGeometry(curve, 28, 0.017, 5)), stemGreen));
    for (let i = 0; i < pairs; i++) {
      const u = 0.16 + (0.84 * i) / (pairs - 1);
      const p = curve.getPoint(u);
      const tg = curve.getTangent(u);
      const along = Math.atan2(tg.y, tg.x) - Math.PI / 2;
      const size = (0.46 - 0.26 * u) * (0.85 + rand() * 0.3);
      for (const side of i === pairs - 1 ? [0] : [1, -1]) {
        g.add(leaf(roundLeaf, sage[Math.floor(rand() * sage.length)], p, along + side * (0.95 + rand() * 0.4), 0.15 + rand() * 0.45, size));
      }
    }
    return g;
  };

  /** thin stems that end in a head: round "buttons" or soft grass tails */
  const heads = (len: number, count: number, tails: boolean) => {
    const g = new THREE.Group();
    for (let j = 0; j < count; j++) {
      const a = (j - (count - 1) / 2) * 0.22 + (rand() - 0.5) * 0.1;
      const l = len * (0.75 + rand() * 0.3);
      const tip = v3(Math.sin(a) * l, Math.cos(a) * l, 0.12 + rand() * 0.2);
      const mid = v3(tip.x * 0.45 + (rand() - 0.5) * 0.16, tip.y * 0.5, 0.06);
      g.add(stem([v3(0, 0, 0.02), mid, tip], 0.011, stemDry));
      const head = mesh(tails ? tailGeo : ballGeo, (tails ? tailMats : ballMats)[j % (tails ? 2 : 3)]);
      head.position.copy(tip);
      if (tails) {
        const k = 0.8 + rand() * 0.4;
        head.scale.set(0.085 * k, 0.23 * k, 0.085 * k);
        head.rotation.z = -a;
        head.position.addScaledVector(v3(Math.sin(a), Math.cos(a), 0), 0.16 * k);
      } else {
        head.scale.setScalar(0.1 + rand() * 0.06);
      }
      g.add(head);
    }
    return g;
  };

  const flower = (size: number) => {
    const f = new THREE.Group();
    const start = rand() * 6.28;
    for (let i = 0; i < 5; i++) f.add(leaf(petalGeo, petalMats[i % 2], v3(0, 0, 0), start + (i * Math.PI * 2) / 5 + (rand() - 0.5) * 0.2, 0.5 + rand() * 0.15, size));
    const c = mesh(pollenGeo, pollen);
    c.scale.setScalar(size * 0.17);
    c.position.z = size * 0.06;
    f.add(c);
    f.rotation.set((rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5, 0);
    return f;
  };
  const blossom = (len: number) => {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0.02), v3(0.1 * len, len * 0.4, 0.1), v3(-0.05 * len, len * 0.75, 0.16), v3(0.04 * len, len, 0.2)]);
    g.add(mesh(keep(new THREE.TubeGeometry(curve, 28, 0.015, 5)), stemGreen));
    g.add(at(flower(0.34), 0.04 * len, len, 0.24));
    for (const [u, side, size] of [[0.72, 1, 0.27], [0.5, -1, 0.3]] as const) {
      const p = curve.getPoint(u);
      const tip = v3(p.x + side * 0.32, p.y + 0.24, p.z + 0.1);
      g.add(stem([p, v3((p.x + tip.x) / 2, p.y + 0.16, p.z + 0.05), tip], 0.011, stemGreen));
      g.add(at(flower(size), tip.x, tip.y, tip.z + 0.03));
    }
    for (const [u, side] of [[0.2, 1], [0.32, -1], [0.58, 1], [0.86, -1]] as const) {
      const p = curve.getPoint(u);
      g.add(leaf(sharpLeaf, sage[Math.floor(rand() * sage.length)], p, side * (0.8 + rand() * 0.4), 0.2 + rand() * 0.3, 0.4 + rand() * 0.14));
    }
    return g;
  };

  // two bunches that come in from outside the frame, like a styled photograph
  const TR = v3(2, 3.2, 0);
  const BL = v3(-2.25, -2.45, 0);
  const bunchTR = new THREE.Group();
  const bunchBL = new THREE.Group();
  sprig(bunchTR, heads(2.2, 3, true), 2.05, 0.02);
  sprig(bunchTR, eucalyptus(2.9, 7), 2.5, 0.1);
  sprig(bunchTR, heads(1.9, 4, false), 2.85, 0.06);
  sprig(bunchBL, eucalyptus(2.2, 5), -0.14, 0.02);
  sprig(bunchBL, heads(1.6, 3, false), -1.16, 0.04);
  sprig(bunchBL, blossom(2.4), -0.62, 0.1);
  stage.add(bunchTR, bunchBL);

  /* ── falling petals ── */
  const PETALS = 20;
  const petals = new THREE.InstancedMesh(petalGeo, lambert(0xffffff, { side: THREE.DoubleSide }), PETALS);
  petals.castShadow = true;
  petals.frustumCulled = false;
  const petalData = Array.from({ length: PETALS }, () => ({
    x: (rand() - 0.5) * 9,
    y: (rand() - 0.5) * 9.2,
    z: 0.4 + rand() * 2.2,
    s: 0.13 + rand() * 0.1,
    speed: 0.1 + rand() * 0.14,
    sway: 0.3 + rand() * 0.5,
    spin: 0.25 + rand() * 0.5,
    phase: rand() * 6.28,
  }));
  const tint = new THREE.Color();
  petalData.forEach((_, i) => petals.setColorAt(i, tint.set(i % 3 === 0 ? "#f3ddd2" : i % 3 === 1 ? "#fbf4e6" : "#f7ead9")));
  stage.add(petals);
  const dummy = new THREE.Object3D();

  /* ── phone ── */
  const phone = new THREE.Group();
  const bodyGeo = keep(new THREE.ExtrudeGeometry(roundedRect(1.52, 3.08, 0.23), { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 12 }));
  bodyGeo.translate(0, 0, -0.045);
  phone.add(mesh(bodyGeo, keep(new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: 0.32, metalness: 0.7, envMap, envMapIntensity: 1 }))));
  const chat = document.createElement("canvas");
  chat.width = SW * PX;
  chat.height = SH * PX;
  const chatTex = keep(new THREE.CanvasTexture(chat));
  chatTex.colorSpace = THREE.SRGBColorSpace;
  chatTex.anisotropy = maxAniso;
  const paint = () => {
    drawChat(chat, opts.fontFamily);
    chatTex.needsUpdate = true;
    dirty = true;
  };
  paint();
  // the interface font may still be loading: draw the screen again once it is there
  void document.fonts?.ready.then(() => !dead && paint());
  const screenGeo = keep(new THREE.ShapeGeometry(roundedRect(SW, SH, 0.18), 10));
  {
    const p = screenGeo.getAttribute("position");
    const uv = screenGeo.getAttribute("uv");
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SW + 0.5, p.getY(i) / SH + 0.5);
  }
  phone.add(at(mesh(screenGeo, keep(new THREE.MeshBasicMaterial({ map: chatTex })), false), 0, 0, 0.0715));
  phone.visible = false;
  stage.add(phone);

  /* ── paper plane ── */
  const planeGeo = keep(new THREE.BufferGeometry());
  {
    const nose = [0, 0, 0.9];
    const wingL = [-0.62, 0.1, -0.7];
    const wingR = [0.62, 0.1, -0.7];
    const inL = [-0.09, 0, -0.7];
    const inR = [0.09, 0, -0.7];
    const keel = [0, -0.26, -0.7];
    planeGeo.setAttribute("position", new THREE.Float32BufferAttribute([nose, wingL, inL, nose, inR, wingR, nose, inL, keel, nose, keel, inR].flat(), 3));
    planeGeo.computeVertexNormals();
  }
  const plane = mesh(planeGeo, lambert("#fffdf8", { side: THREE.DoubleSide }));
  plane.visible = false;
  stage.add(plane);
  const flight = new THREE.QuadraticBezierCurve3(v3(-5.5, -2.4, 0.6), v3(-3.4, 1.7, 2.6), v3(-1.4, 1.25, 1.5));

  /* ── the story ── */
  let fanScale = 0.6;
  let fanX = -0.55;
  let baseY = 0;
  let lower = 0;
  let ringScale = 2.7;
  const envA = pose(0, 0.05, 0, 0, 0, -0.11, 1);
  const envB = pose(-0.55, -1.75, 0, 0, 0, -0.3, 0.92);
  const envC = pose(-1.3, -5.6, 0, 0, 0, -0.62, 0.9);
  const present = pose(0.12, 0.3, 1.7, -0.06, -0.2, 0.05, 1.12);
  const phoneA = pose(0.6, -6.6, 0.4, 0.5, -1.1, 0.35, 1);
  const phoneB = pose(0.05, 0, 0.75, -0.07, -0.3, 0.05, 1.08);
  const phoneC = pose(-1.6, -7.2, 0.4, 0.4, 0.9, -0.35, 1);
  const slotLocal = pose(SLOT.x, SLOT.y, 0.09, 0, 0, 0, SLOT.scale);
  const ringsA = pose(1.02, -1.52, 0.05, 0, 0, 0.2, 1);
  const ringsB = pose(3.5, -3.7, 0.05, 0, 0, 2.2, 1);
  const ringsC = pose(4, -3.8, 0.4, 0.2, -0.6, 1.4, 1);
  const ringsD = pose(1.3, -1.6, 0.3, 0.25, 0.25, 0.2, 1);
  const ringsE = pose(-0.1, 0.15, 2.2, 0.5, 0, 0.12, 1);
  // the second ring: leaning on the first one, or passing through it like a chain link
  const leanB = pose(0.4, 0.13, 0.15, 0.6, -0.4, 0);
  const linkB = pose(0.33, 0, 0, 1.38, 0.12, 0);
  const B = pose(0, 0, 0);
  const E = pose(0, 0, 0);
  const C = pose(0, 0, 0);
  const inEnvelope = pose(0, 0, 0);
  const fanC = pose(0, 0, 0);
  const F = pose(0, 0, 0);
  const P = pose(0, 0, 0);
  const R = pose(0, 0, 0);
  const local = pose(0, 0, 0);
  const euler = new THREE.Euler();
  const spin = new THREE.Quaternion();
  const point = v3(0, 0, 0);
  const ahead = v3(0, 0, 0);

  /** t: 0 … MOVES (one unit per move), time: seconds of idle motion */
  function update(t: number, time: number) {
    // phones: the first chapter has the most text under the scene; after it the scene can sit lower
    stage.position.y = baseY - lower * seg(t, 0.4, 1);

    // envelope: opens, then slides away under the invitation
    if (t <= 1) mix(E, envA, envB, seg(t, 0.45, 1));
    else mix(E, envB, envC, seg(t, 1, 1.7));
    apply(envelope, E);
    envelope.visible = t < 1.75;
    flap.rotation.x = -Math.PI * 0.985 * seg(t, 0.06, 0.42);

    // phone: comes up from below for the third move, leaves with the invitation on the fourth
    if (t <= 3) mix(P, phoneA, phoneB, seg(t, 2.1, 2.85));
    else mix(P, phoneB, phoneC, seg(t, 3.08, 3.75));
    P.p.y += Math.sin(time * 0.9) * 0.035 * seg(t, 2.6, 3);
    phone.visible = t > 2.05 && t < 3.8;
    apply(phone, P);

    // invitation: out of the envelope → shown → middle of the fan → into the chat
    local.p.set(0, -0.02 + 2.87 * seg(t, 0.28, 0.66), 0.015);
    local.q.identity();
    compose(inEnvelope, E, local);
    mix(C, inEnvelope, present, seg(t, 0.6, 1));
    if (t > 1) {
      fanC.p.set(fanX, 0.25, 1.1);
      fanC.q.setFromEuler(euler.set(-0.1, 0, (t - 2) * 0.1));
      fanC.s = fanScale;
      mix(C, present, fanC, seg(t, 1.05, 1.75));
      if (t > 2) {
        compose(F, P, slotLocal);
        mix(C, fanC, F, seg(t, 2.25, 2.9));
      }
    }
    C.p.y += Math.sin(time * 1.2) * 0.04 * seg(t, 0.8, 1) * (1 - seg(t, 2.3, 2.8));
    card.visible = phone.visible || t <= 2.05;
    apply(card, C);

    // the other designs follow the invitation and spread around a point far below it
    const spread = seg(t, 1.2, 1.85) * (1 - seg(t, 2.08, 2.5));
    const radius = 6.4;
    for (const { m, k } of fan) {
      m.visible = spread > 0.002;
      if (!m.visible) continue;
      const a = k * 0.135 * spread;
      local.p.set(radius * Math.sin(a), radius * (Math.cos(a) - 1), -0.06 * Math.abs(k) - 0.01);
      local.q.setFromEuler(euler.set(0, -a * 0.5, -a));
      compose(F, C, local);
      apply(m, F);
    }

    // rings: next to the envelope, away while the cards are shown, back beside the phone,
    // then to the middle, large and linked, turning with the scroll
    if (t < 2.2) mix(R, ringsA, ringsB, seg(t, 0.15, 0.9));
    else if (t <= 3) mix(R, ringsC, ringsD, seg(t, 2.35, 2.95));
    else {
      ringsE.s = ringScale;
      mix(R, ringsD, ringsE, seg(t, 3.1, 3.85));
    }
    R.q.multiply(spin.setFromEuler(euler.set(0, time * 0.45 * seg(t, 2.6, 3) + Math.max(0, t - 3) * 2.6, 0)));
    rings.visible = t < 1 || t > 2.3;
    apply(rings, R);
    mix(B, leanB, linkB, seg(t, 3.1, 3.8));
    apply(ringB, B);

    // flowers drift out of the way and back; a light breeze moves each sprig
    const drift = t < 1 ? 0.4 * seg(t, 0.3, 1) : t < 2 ? 0.4 + 0.45 * seg(t, 1, 2) : t < 3 ? 0.85 - 0.5 * seg(t, 2.2, 3) : 0.35 + 0.3 * seg(t, 3.1, 4);
    bunchTR.position.set(TR.x + 0.25 * drift, TR.y + 0.8 * drift, 0);
    bunchBL.position.set(BL.x - 0.75 * drift, BL.y - 0.66 * drift, 0);
    bunchTR.rotation.z = 0.07 * drift;
    bunchBL.rotation.z = 0.07 * drift;
    for (const s of sprigs) s.g.rotation.z = s.turn + Math.sin(time * 0.7 + s.phase) * 0.018;

    // petals fall slowly; scrolling carries them up with the page
    for (let i = 0; i < PETALS; i++) {
      const b = petalData[i];
      const y = ((((b.y - time * b.speed + t * 1.1 + 4.6) % 9.2) + 9.2) % 9.2) - 4.6;
      dummy.position.set(b.x + Math.sin(time * b.sway + b.phase) * 0.35, y, b.z);
      dummy.rotation.set(time * b.spin + b.phase, time * b.spin * 0.7 + b.phase * 2, b.phase);
      dummy.scale.setScalar(b.s);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    // paper plane: flies in along a curve, hovers, then carries on out of the frame
    const u = seg(t, 2.3, 2.95);
    const away = seg(t, 3.05, 3.6);
    plane.visible = t > 2.28 && t < 3.62;
    if (plane.visible) {
      flight.getPoint(u, point);
      flight.getTangent(u, ahead);
      point.addScaledVector(ahead, away * 7);
      ahead.add(point);
      point.y += Math.sin(time * 1.4) * 0.05 * u;
      plane.position.copy(point);
      plane.lookAt(stage.localToWorld(ahead));
      plane.rotateZ(0.2 - 0.7 * (1 - u));
      plane.scale.setScalar(0.5);
    }
  }

  /* ── size ── */
  function layout() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const vh = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const vw = vh * camera.aspect;
    const wide = w >= 1024;
    // wide screens: the scene takes the right half, text the left; otherwise the scene sits above the text
    const scale = wide ? Math.min(1, (vw * 0.5) / 4.7) : Math.min(vw / 3.9, (vh * 0.5) / 3.9);
    const ax = wide ? vw * 0.18 : 0;
    const ay = wide ? -0.1 : vh * 0.21;
    fanScale = wide ? 0.6 : 0.5;
    fanX = wide ? -0.55 : 0; // wide screens: keep the fan clear of the index on the right
    ringScale = wide ? 2.7 : 2;
    present.s = wide ? 1.12 : 1;
    baseY = ay;
    lower = wide ? 0 : vh * 0.045;
    stage.position.set(ax, ay, 0);
    stage.scale.setScalar(scale);
    sun.position.set(ax - 3, ay + 4.5, 10);
    sun.target.position.set(ax, ay, 0);
    sun.target.updateMatrixWorld();
    dirty = true;
  }
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();

  /* ── pointer: the whole arrangement leans a little towards the mouse ── */
  let px = 0;
  let py = 0;
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    px = (e.clientX / window.innerWidth) * 2 - 1;
    py = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!opts.reducedMotion) window.addEventListener("pointermove", onPointer, { passive: true });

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
      // no travel between the moves and no idle motion: show the nearest finished state
      const snap = Math.round(target * MOVES) / MOVES;
      if (snap === current && !dirty && ready) return;
      current = snap;
    } else {
      time += dt;
      current += (target - current) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - current) < 0.0004) current = target;
      stage.rotation.y += (px * 0.07 - stage.rotation.y) * Math.min(1, dt * 4);
      stage.rotation.x += (py * 0.05 - stage.rotation.x) * Math.min(1, dt * 4);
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
      window.removeEventListener("pointermove", onPointer);
      petals.dispose();
      for (const x of bin) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
