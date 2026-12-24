import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { LogoMark } from "@/components/Logo";

/** Estúdio cinza com faixas de luz e uma faixa preta: é o reflexo delas que faz o metal parecer cromo. */
const studio = () => {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x6a716e, side: THREE.BackSide })));
  const light = (w: number, h: number, x: number, y: number, z: number, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  light(16, 6, 0, 11, 4, 5);
  light(3, 14, -11, 1, 4, 4);
  light(2, 12, 10, 0, 6, 5);
  // Atrás da câmera: é o que as faces de frente refletem.
  light(16, 5, 0, 5.5, 12, 1.5);
  light(16, 3, 0, -1, 13, 0.55);
  light(16, 2, 0, -6, 11, 1.1);
  light(12, 3, 0, -11, 2, 0.8);
  light(26, 1.6, 0, 2, 11, 0.01);
  return scene;
};

const clear = (root: THREE.Object3D) => root.traverse((o) => {
  if (!(o instanceof THREE.Mesh)) return;
  o.geometry.dispose();
  (o.material as THREE.Material).dispose();
});

const METAL = { silver: 0xf2f4f3, gold: 0xf2b83a };

/** Símbolo do +Ctrl em 3D, de metal polido: prata ou ouro. Gira devagar e segue o ponteiro; sem WebGL, mostra o símbolo normal. */
const ChromeLogo = ({ metal = "silver", className = "h-32 w-32" }: { metal?: keyof typeof METAL; className?: string }) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const el = box.current, target = canvas.current;
    if (!el || !target) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: target, alpha: true, antialias: true }); }
    catch { setFlat(true); return; }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.z = 6.4;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = studio();
    const env = pmrem.fromScene(room, 0.03);
    scene.environment = env.texture;
    clear(room);
    pmrem.dispose();

    const logo = new THREE.Group();
    scene.add(logo);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, alive = true, visible = true, ready = false, px = 0, py = 0;

    const draw = (ms: number) => {
      frame = 0;
      if (!alive || !visible || !ready) return;
      const t = still ? 0 : ms / 1000;
      logo.rotation.y += ((still ? -0.4 : Math.sin(t * 0.7) * 0.55 + px * 0.5) - logo.rotation.y) * (still ? 1 : 0.06);
      logo.rotation.x += ((still ? 0.2 : Math.sin(t * 0.5) * 0.14 + py * 0.35) - logo.rotation.x) * (still ? 1 : 0.06);
      renderer.render(scene, camera);
      if (!still) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

    fetch("/assets/logo.svg").then((r) => { if (!r.ok) throw new Error("logo"); return r.text(); }).then((svg) => {
      if (!alive) return;
      const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p));
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 2, bevelEnabled: true, bevelThickness: 5, bevelSize: 6, bevelOffset: -6.3, bevelSegments: 24, curveSegments: 40 });
      geometry.center();
      // O SVG cresce para baixo: meia-volta em X põe de pé sem virar as faces do avesso.
      geometry.rotateX(Math.PI);
      geometry.scale(0.05, 0.05, 0.05);
      logo.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: METAL[metal], metalness: 1, roughness: 0.06 })));
      ready = true;
      wake();
    }).catch(() => { if (alive) setFlat(true); });

    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      wake();
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / 300, -1, 1);
      py = THREE.MathUtils.clamp((e.clientY - r.top - r.height / 2) / 300, -1, 1);
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(el);
    // Fora da tela não desenha, para não gastar bateria.
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    seen.observe(el);
    window.addEventListener("pointermove", move, { passive: true });

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", move);
      clear(scene);
      env.dispose();
      renderer.dispose();
    };
  }, [metal]);

  return (
    <div ref={box} className={className} aria-hidden="true">
      {flat ? <LogoMark className="h-full w-full p-4" /> : <canvas ref={canvas} className="block h-full w-full" />}
    </div>
  );
};

export default ChromeLogo;
