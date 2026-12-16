import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Textura de uma cédula fictícia do +Ctrl (não imita nenhuma moeda real). */
function noteTexture(front: boolean) {
  const W = 1024, H = 470;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, front ? "#d9e8d6" : "#cfe0cd");
  grad.addColorStop(0.5, front ? "#b9d6b8" : "#b2cfb1");
  grad.addColorStop(1, front ? "#9cc39f" : "#97bd99");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // fibras do papel
  for (let i = 0; i < 1400; i++) {
    g.strokeStyle = `rgba(20,70,45,${Math.random() * 0.06})`;
    g.lineWidth = Math.random();
    const x = Math.random() * W, y = Math.random() * H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18); g.stroke();
  }
  // guilhoché
  const rosette = (cx: number, cy: number, R: number, n: number, a: number) => {
    g.strokeStyle = `rgba(12,59,44,${a})`; g.lineWidth = 1;
    for (let k = 0; k < n; k++) {
      g.beginPath();
      for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.02) {
        const r = R * (0.62 + 0.38 * Math.cos(7 * t + k * 0.35));
        const x = cx + r * Math.cos(t + k * 0.09), y = cy + r * Math.sin(t + k * 0.09);
        if (t === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  };
  rosette(front ? 780 : 240, H / 2, 170, 36, 0.22);
  rosette(front ? 150 : 870, H / 2, 95, 22, 0.18);
  for (let y = 18; y < H; y += 6) {
    g.strokeStyle = "rgba(12,59,44,.07)"; g.beginPath();
    for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / 40 + y / 30) * 3);
    g.stroke();
  }
  // moldura
  g.strokeStyle = "rgba(12,59,44,.55)"; g.lineWidth = 6; g.strokeRect(22, 22, W - 44, H - 44);
  g.lineWidth = 1.5; g.strokeRect(36, 36, W - 72, H - 72);
  g.fillStyle = "#0c3b2c";
  g.font = "600 30px Georgia, serif"; g.textAlign = "left";
  g.fillText("MAISCTRL", 64, 92);
  g.font = "italic 22px Georgia, serif";
  g.fillText("vale cada centavo que você controla", 64, 126);
  g.font = "700 150px Georgia, serif"; g.textAlign = front ? "left" : "right";
  g.fillText("100", front ? 64 : W - 64, H - 70);
  g.font = "700 64px Georgia, serif"; g.textAlign = "right";
  g.fillText("+", W - 70, 110);
  g.font = "12px monospace"; g.textAlign = "left"; g.fillStyle = "rgba(12,59,44,.6)";
  g.fillText("CTRL".repeat(60), 40, H - 30);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const Banknotes = ({ count = 22 }: { count?: number }) => {
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0, 14);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x0c3b2c, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(5, 6, 9);
    scene.add(key);

    const front = noteTexture(true);
    const back = noteTexture(false);
    const matF = new THREE.MeshStandardMaterial({ map: front, roughness: 0.85, side: THREE.FrontSide });
    const matB = new THREE.MeshStandardMaterial({ map: back, roughness: 0.85, side: THREE.BackSide });

    const narrow = el.clientWidth < 768;
    const notes: { g: THREE.Group; geo: THREE.PlaneGeometry; base: THREE.Vector3; sp: number; ph: number; rz: number; drift: number }[] = [];
    for (let i = 0; i < count; i++) {
      const geo = new THREE.PlaneGeometry(2.6, 1.2, 28, 4);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const bend = (0.15 + Math.random() * 0.35) * (Math.random() > 0.5 ? 1 : -1);
      const wav = Math.random() * 0.12;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        pos.setZ(v, Math.cos((x / 2.6) * Math.PI) * bend * 0.5 + Math.sin(x * 2.1) * wav);
      }
      geo.computeVertexNormals();
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, matF));
      g.add(new THREE.Mesh(geo, matB));
      const base = new THREE.Vector3(
        narrow ? (Math.random() - 0.5) * 7 : 1 + Math.random() * 9,
        (Math.random() - 0.5) * (narrow ? 14 : 9),
        (Math.random() - 0.5) * 7,
      );
      const s = 0.55 + Math.random() * 0.55;
      g.scale.setScalar(s);
      scene.add(g);
      notes.push({ g, geo, base, sp: 0.2 + Math.random() * 0.5, ph: Math.random() * 6.28, rz: Math.random() * 6.28, drift: 0.5 + Math.random() });
    }

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove);
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0;
    const render = () => {
      const t = reduce ? 0 : clock.getElapsedTime();
      const sc = Math.min(window.scrollY / window.innerHeight, 1.5);
      notes.forEach((n) => {
        n.g.position.set(
          n.base.x + Math.sin(t * n.sp + n.ph) * 0.4 + sc * n.drift * 3,
          n.base.y + Math.cos(t * n.sp * 0.8 + n.ph) * 0.5 + sc * n.drift * 5,
          n.base.z + sc * 4 * n.drift,
        );
        n.g.rotation.set(Math.sin(t * n.sp + n.ph) * 0.6 + sc, t * n.sp * 0.6 + n.ph, n.rz + Math.sin(t * 0.3 + n.ph) * 0.3 + sc * 2);
      });
      camera.position.x += (mouse.x * 1 - camera.position.x) * 0.05;
      camera.position.y += (-mouse.y * 0.7 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (visible) render();
    };
    if (reduce) render(); else tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect(); io.disconnect();
      notes.forEach((n) => n.geo.dispose());
      front.dispose(); back.dispose(); matF.dispose(); matB.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [count]);

  return <div ref={mount} aria-hidden className="absolute inset-0" />;
};

export default Banknotes;
