"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroTemplate = {
  id: string;
  name: string;
  tagline: string;
  bg: string;
};

/**
 * Landing hero: the real invitation templates on a 3D carousel (three.js).
 * Cards fly in, the front one lifts with a gloss sweep and a warm halo, gold sparkles orbit,
 * cards stand on a soft reflective floor. Swipe with inertia snaps to a card; tapping the
 * front card starts the wizard with that template. Falls back to `fallback` without WebGL.
 */
export function HeroCarousel({
  className,
  templates,
  onPick,
  fallback,
}: {
  className?: string;
  templates: HeroTemplate[];
  onPick: (id: string) => void;
  fallback: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ step: (d: number) => void } | null>(null);
  const [front, setFront] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const pickRef = useRef(onPick);
  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    void (async () => {
      const T = await import("three");
      if (disposed || !canvasRef.current || !wrap.current) return;
      const canvas = canvasRef.current;
      const box = wrap.current;
      let R: import("three").WebGLRenderer;
      try {
        R = new T.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch {
        setFailed(true);
        return;
      }
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      R.outputColorSpace = T.SRGBColorSpace;
      R.toneMapping = T.NoToneMapping;

      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const N = templates.length;
      const STEP = (Math.PI * 2) / N;
      const CW = 1.48,
        CH = 2.1,
        RAD = 3.1;
      const BG = 0xfbf8f3; // same as the page — the scene has no box of its own

      const scene = new T.Scene();
      scene.fog = new T.Fog(BG, 6.6, 11.5);
      const cam = new T.PerspectiveCamera(31, 1, 0.1, 40);
      cam.position.set(0, 1.0, 8.1);
      cam.lookAt(0, -0.62, 0);

      // ---------- shared textures ----------
      const canvasTex = (
        w: number,
        h: number,
        draw: (x: CanvasRenderingContext2D) => void,
        srgb = false,
      ) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        draw(c.getContext("2d")!);
        const t = new T.CanvasTexture(c);
        if (srgb) t.colorSpace = T.SRGBColorSpace;
        return t;
      };
      const radial = (stops: [number, string][]) =>
        canvasTex(128, 128, (x) => {
          const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
          stops.forEach(([o, s]) => g.addColorStop(o, s));
          x.fillStyle = g;
          x.fillRect(0, 0, 128, 128);
        });
      const shadowTex = radial([
        [0, "rgba(40,30,20,.55)"],
        [1, "rgba(40,30,20,0)"],
      ]);
      const haloTex = radial([
        [0, "rgba(233,200,130,.9)"],
        [0.45, "rgba(233,200,130,.35)"],
        [1, "rgba(233,200,130,0)"],
      ]);
      const dotTex = radial([
        [0, "rgba(255,255,255,1)"],
        [0.4, "rgba(255,255,255,.6)"],
        [1, "rgba(255,255,255,0)"],
      ]);
      const sheenTex = canvasTex(512, 4, (x) => {
        const g = x.createLinearGradient(0, 0, 512, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.44, "rgba(255,255,255,0)");
        g.addColorStop(0.5, "rgba(255,255,255,.85)");
        g.addColorStop(0.56, "rgba(255,255,255,0)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 512, 4);
      });
      const fadeTex = canvasTex(4, 256, (x) => {
        const g = x.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "#000");
        g.addColorStop(0.45, "#000");
        g.addColorStop(1, "#777");
        x.fillStyle = g;
        x.fillRect(0, 0, 4, 256);
      });

      // rounded card shape with UVs 0..1
      const shape = new T.Shape();
      const r = 0.07,
        w2 = CW / 2,
        h2 = CH / 2;
      shape.moveTo(-w2 + r, -h2);
      shape.lineTo(w2 - r, -h2);
      shape.quadraticCurveTo(w2, -h2, w2, -h2 + r);
      shape.lineTo(w2, h2 - r);
      shape.quadraticCurveTo(w2, h2, w2 - r, h2);
      shape.lineTo(-w2 + r, h2);
      shape.quadraticCurveTo(-w2, h2, -w2, h2 - r);
      shape.lineTo(-w2, -h2 + r);
      shape.quadraticCurveTo(-w2, -h2, -w2 + r, -h2);
      const faceGeo = new T.ShapeGeometry(shape, 6);
      {
        const p = faceGeo.attributes.position,
          uv = faceGeo.attributes.uv;
        for (let i = 0; i < p.count; i++)
          uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5);
      }
      const bodyGeo = new T.ExtrudeGeometry(shape, {
        depth: 0.03,
        bevelEnabled: false,
        curveSegments: 6,
      });
      bodyGeo.translate(0, 0, -0.031);
      const bodyMat = new T.MeshBasicMaterial({ color: 0xe6dccb });
      const shadowGeo = new T.PlaneGeometry(CW * 1.5, 0.55);

      const loader = new T.TextureLoader();
      const ring = new T.Group();
      const mirror = new T.Group();
      mirror.scale.y = -1;
      mirror.position.y = -CH - 0.04;
      scene.add(ring, mirror);

      type Card = {
        holder: import("three").Group;
        refl: import("three").Group;
        face: import("three").MeshBasicMaterial;
        rface: import("three").MeshBasicMaterial;
        sheen: import("three").MeshBasicMaterial;
        a: number;
        lift: number;
      };
      const cards: Card[] = templates.map((t, i) => {
        const face = new T.MeshBasicMaterial({ color: 0xffffff });
        const pre = new T.Color(t.bg.startsWith("#") ? t.bg : "#f3ece0");
        face.color.copy(pre);
        loader.load(`/hero/${t.id}.jpg`, (tex) => {
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = R.capabilities.getMaxAnisotropy();
          face.map = tex;
          face.color.set(0xffffff);
          face.needsUpdate = true;
          rface.map = tex;
          rface.color.set(0xffffff);
          rface.needsUpdate = true;
        });
        const holder = new T.Group();
        holder.add(new T.Mesh(bodyGeo, bodyMat));
        const fm = new T.Mesh(faceGeo, face);
        fm.position.z = 0.001;
        fm.userData.index = i;
        holder.add(fm);
        const sheen = new T.MeshBasicMaterial({
          map: sheenTex.clone(),
          transparent: true,
          opacity: 0,
          blending: T.AdditiveBlending,
          depthWrite: false,
        });
        sheen.map!.center.set(0.5, 0.5);
        sheen.map!.rotation = 0.5;
        const sm = new T.Mesh(faceGeo, sheen);
        sm.position.z = 0.004;
        holder.add(sm);
        const sh = new T.Mesh(
          shadowGeo,
          new T.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.55,
          }),
        );
        sh.rotation.x = -Math.PI / 2;
        sh.position.set(0, -h2 - 0.01, 0.1);
        holder.add(sh);
        ring.add(holder);

        const rface = new T.MeshBasicMaterial({
          color: pre.clone(),
          transparent: true,
          opacity: 0.16,
          alphaMap: fadeTex,
          depthWrite: false,
        });
        const refl = new T.Group();
        refl.add(new T.Mesh(faceGeo, rface));
        mirror.add(refl);
        return { holder, refl, face, rface, sheen, a: i * STEP, lift: 0 };
      });

      // halo behind the front card + gold dust
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.5,
        }),
      );
      halo.scale.set(3.6, 3.6, 1);
      halo.position.set(0, 0.15, RAD - 0.6);
      scene.add(halo);
      const DUST = 90;
      const dp = new Float32Array(DUST * 3);
      const seeds: number[] = [];
      for (let i = 0; i < DUST; i++) {
        dp[i * 3] = (Math.random() - 0.5) * 7;
        dp[i * 3 + 1] = (Math.random() - 0.5) * 4.5;
        dp[i * 3 + 2] = Math.random() * 4 + 1;
        seeds.push(Math.random() * 6.28);
      }
      const dustGeo = new T.BufferGeometry();
      dustGeo.setAttribute("position", new T.BufferAttribute(dp, 3));
      const dustMat = new T.PointsMaterial({
        map: dotTex,
        color: 0xc9a25e,
        size: 0.07,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      scene.add(new T.Points(dustGeo, dustMat));

      // orbiting sparkles: four-point twinkling stars circling the carousel at their own speeds
      const SPARK = 90;
      const sp = new Float32Array(SPARK * 3);
      const sPhase = new Float32Array(SPARK);
      const sSize = new Float32Array(SPARK);
      const orbit = Array.from({ length: SPARK }, () => ({
        a: Math.random() * Math.PI * 2,
        r: RAD + 0.4 + Math.random() * 1.6,
        y: -1.2 + Math.random() * 3.2,
        w: (0.12 + Math.random() * 0.25) * (Math.random() < 0.25 ? -1 : 1),
        bob: Math.random() * 6.28,
      }));
      for (let i = 0; i < SPARK; i++) {
        sPhase[i] = Math.random();
        sSize[i] = 0.07 + Math.random() * 0.12;
      }
      const sparkGeo = new T.BufferGeometry();
      sparkGeo.setAttribute("position", new T.BufferAttribute(sp, 3));
      sparkGeo.setAttribute("phase", new T.BufferAttribute(sPhase, 1));
      sparkGeo.setAttribute("size", new T.BufferAttribute(sSize, 1));
      const sparkMat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 }, color: { value: new T.Color(0xc59a4c) }, scale: { value: 1 } },
        vertexShader: `attribute float phase; attribute float size; uniform float time; uniform float scale; varying float vA;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float tw = 0.5 + 0.5 * sin(time * 2.4 + phase * 6.2832);
            vA = 0.25 + 0.75 * tw * tw;
            gl_PointSize = size * (0.55 + 0.75 * tw) * scale / -mv.z;
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 color; varying float vA;
          void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c);
            float core = smoothstep(0.22, 0.0, d);
            float rays = max(0.0, 1.0 - abs(c.x) * 16.0) * max(0.0, 1.0 - abs(c.y) * 2.0) + max(0.0, 1.0 - abs(c.y) * 16.0) * max(0.0, 1.0 - abs(c.x) * 2.0);
            float a = max(core, rays * 0.9) * vA; if (a < 0.01) discard;
            gl_FragColor = vec4(mix(color, vec3(1.0, 0.97, 0.88), core * 0.6), a); }`,
      });
      scene.add(new T.Points(sparkGeo, sparkMat));

      // ---------- motion state ----------
      let ry = 0,
        vy = 0,
        target = 0,
        snapping = true;
      let dragging = false,
        downX = 0,
        lastX = 0,
        moved = 0,
        lastMove = performance.now(),
        idleSince = performance.now();
      let px = 0,
        py = 0,
        tx = 0,
        ty = 0;
      let lastFront = -1,
        sweepAt = 0,
        popAt = -10,
        pickedId: string | null = null;
      const frontIndex = (rot: number) =>
        ((Math.round(-rot / STEP) % N) + N) % N;
      const snapTo = (rot: number) => -Math.round(-rot / STEP) * STEP;
      api.current = {
        step: (d) => {
          target = snapTo(ry) - d * STEP;
          snapping = true;
          idleSince = performance.now();
        },
      };

      const ray = new T.Raycaster();
      const ndc = new T.Vector2();
      const onDown = (e: PointerEvent) => {
        dragging = true;
        downX = lastX = e.clientX;
        moved = 0;
        vy = 0;
        snapping = false;
        lastMove = performance.now();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {}
      };
      const onMove = (e: PointerEvent) => {
        const b = canvas.getBoundingClientRect();
        tx = (e.clientX - b.left) / b.width - 0.5;
        ty = (e.clientY - b.top) / b.height - 0.5;
        if (!dragging) return;
        const now = performance.now();
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved = Math.max(moved, Math.abs(e.clientX - downX));
        const d = (dx / b.width) * 2.4;
        ry += d;
        vy = d / Math.max(0.008, (now - lastMove) / 1000);
        lastMove = now;
      };
      const onUp = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        idleSince = performance.now();
        if (moved < 6) {
          const b = canvas.getBoundingClientRect();
          ndc.set(
            ((e.clientX - b.left) / b.width) * 2 - 1,
            -((e.clientY - b.top) / b.height) * 2 + 1,
          );
          ray.setFromCamera(ndc, cam);
          const hit = ray
            .intersectObjects(ring.children, true)
            .find((h) => typeof h.object.userData.index === "number");
          if (hit) {
            const i = hit.object.userData.index as number;
            if (i === frontIndex(ry)) {
              popAt = clock;
              pickedId = templates[i].id;
              setTimeout(() => pickedId && pickRef.current(pickedId), 420);
            } else {
              // rotate the shortest way to the tapped card
              const cur = snapTo(ry);
              let diff = (-cards[i].a - cur) % (Math.PI * 2);
              if (diff > Math.PI) diff -= Math.PI * 2;
              if (diff < -Math.PI) diff += Math.PI * 2;
              target = cur + diff;
              snapping = true;
              return;
            }
          }
        }
        const fling = Math.max(
          -6,
          Math.min(6, performance.now() - lastMove > 90 ? 0 : vy),
        );
        target = snapTo(ry + fling * 0.28);
        snapping = true;
      };
      const onLeave = () => {
        tx = ty = 0;
      };
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
      canvas.addEventListener("pointerleave", onLeave);

      const resize = () => {
        const w = box.clientWidth,
          h = box.clientHeight;
        if (!w || !h) return;
        R.setSize(w, h, false);
        cam.aspect = w / h;
        cam.fov = w / h < 0.8 ? 36 : 31;
        cam.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(box);
      resize();

      let visible = true;
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
      });
      io.observe(box);

      const easeOut = (x: number) =>
        1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
      let clock = 0,
        last = performance.now(),
        raf = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden) {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        clock += dt;

        // auto-advance one card every 3.2s when idle
        if (!dragging && !reduce && now - idleSince > 3200) {
          target = snapTo(ry) - STEP;
          snapping = true;
          idleSince = now;
        }
        if (!dragging && snapping) ry += (target - ry) * Math.min(1, dt * 5.5);

        px += (tx - px) * Math.min(1, dt * 4);
        py += (ty - py) * Math.min(1, dt * 4);
        const fi = frontIndex(ry);
        if (fi !== lastFront) {
          lastFront = fi;
          sweepAt = clock;
          setFront(fi);
        }

        cards.forEach((c, i) => {
          const intro = reduce ? 1 : easeOut((clock - 0.15 - i * 0.05) / 1.1);
          const a = c.a + ry + (1 - intro) * 2.2;
          const facing = Math.cos(a);
          const isFront = i === fi;
          c.lift +=
            ((isFront && !dragging ? 1 : 0) - c.lift) * Math.min(1, dt * 6);
          const pop =
            Math.max(0, 1 - (clock - popAt) / 0.4) * (isFront ? 1 : 0);
          const s =
            (0.86 +
              0.14 * Math.max(0, facing) +
              c.lift * 0.08 +
              Math.sin(pop * Math.PI) * 0.06) *
            (0.4 + 0.6 * intro);
          const y =
            c.lift * 0.16 +
            Math.sin(clock * 1.2 + i) * 0.03 -
            (1 - intro) * 2.5;
          const rad = RAD + c.lift * 0.35;
          c.holder.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
          c.holder.rotation.set(-py * 0.25 * c.lift, a + px * 0.35 * c.lift, 0);
          c.holder.scale.setScalar(s);
          c.refl.position.copy(c.holder.position);
          c.refl.rotation.y = a;
          c.refl.scale.setScalar(s);
          // fake lighting: cards turned away are darker
          const lum = 0.62 + 0.38 * Math.max(0, facing);
          if (c.face.map) c.face.color.setScalar(lum);
          c.rface.opacity = 0.16 * intro * Math.max(0, facing);
          // gloss sweep when a card arrives in front, then every ~4s
          const since = clock - sweepAt;
          const phase = isFront ? (since % 4.2) / 1.1 : 2;
          c.sheen.opacity = phase < 1 ? Math.sin(phase * Math.PI) * 0.55 : 0;
          c.sheen.map!.offset.x = 0.75 - phase * 1.5;
        });
        halo.material.opacity = 0.38 + Math.sin(clock * 1.6) * 0.08;
        halo.position.y = 0.15 + cards[fi].lift * 0.16;

        for (let i = 0; i < DUST; i++) {
          dp[i * 3 + 1] += dt * (0.08 + (i % 5) * 0.025);
          dp[i * 3] += Math.sin(clock * 0.6 + seeds[i]) * dt * 0.06;
          if (dp[i * 3 + 1] > 2.4) dp[i * 3 + 1] = -2.2;
        }
        dustGeo.attributes.position.needsUpdate = true;
        dustMat.opacity = 0.7 + Math.sin(clock * 2) * 0.15;

        for (let i = 0; i < SPARK; i++) {
          const o = orbit[i];
          o.a += o.w * dt;
          sp[i * 3] = Math.sin(o.a) * o.r;
          sp[i * 3 + 1] = o.y + Math.sin(clock * 0.9 + o.bob) * 0.18;
          sp[i * 3 + 2] = Math.cos(o.a) * o.r;
        }
        sparkGeo.attributes.position.needsUpdate = true;
        sparkMat.uniforms.time.value = clock;
        sparkMat.uniforms.scale.value = R.getPixelRatio() * box.clientHeight * 0.9;

        cam.position.x = px * 0.5;
        cam.position.y = 1.0 - py * 0.3;
        cam.lookAt(0, -0.62, 0);
        R.render(scene, cam);
      };
      raf = requestAnimationFrame(loop);
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("pointerleave", onLeave);
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material)
            ? m.material
            : m.material
              ? [m.material]
              : [];
          mats.forEach((mt) => {
            (mt as import("three").MeshBasicMaterial).map?.dispose();
            mt.dispose();
          });
        });
        R.dispose();
        api.current = null;
      };
    })().catch(() => setFailed(true));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [templates]);

  if (failed) return <>{fallback}</>;
  const t = templates[front];

  return (
    <div
      className={cn("relative", className)}
      tabIndex={0}
      role="region"
      aria-roledescription="karusel"
      aria-label="Taklifnoma dizaynlari"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") api.current?.step(-1);
        if (e.key === "ArrowRight") api.current?.step(1);
        if (e.key === "Enter") onPick(t.id);
      }}
    >
      <div ref={wrap} className="relative h-[clamp(390px,60dvh,560px)] w-full">
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 size-full touch-pan-y [mask-image:linear-gradient(to_bottom,transparent_0,black_5%,black_78%,transparent_100%)] cursor-grab transition-opacity duration-700 active:cursor-grabbing ${ready ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      <button
        type="button"
        aria-label="Oldingi dizayn"
        onClick={() => api.current?.step(-1)}
        className="absolute left-2 top-[46%] grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur active:scale-95"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Keyingi dizayn"
        onClick={() => api.current?.step(1)}
        className="absolute right-2 top-[46%] grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur active:scale-95"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}
