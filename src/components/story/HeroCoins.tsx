import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Moedas flutuando no herói. Reage ao mouse e ao scroll. Three.js puro, sem lib extra. */
const HeroCoins = () => {
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 16);

    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 6, 8);
    scene.add(key);
    const rim = new THREE.PointLight(0x1fd18a, 12, 40);
    rim.position.set(-6, -3, 4);
    scene.add(rim);

    const narrow = window.innerWidth < 768;
    const COUNT = narrow ? 14 : 30;
    const geo = new THREE.CylinderGeometry(1, 1, 0.16, 48);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.28 });
    const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
    scene.add(mesh);

    const mint = new THREE.Color(0x1fd18a);
    const paper = new THREE.Color(0xc9c5bb);
    const data = Array.from({ length: COUNT }, (_, i) => {
      const s = 0.2 + Math.random() * 0.45;
      mesh.setColorAt(i, i % 5 === 0 ? mint : paper);
      return {
        x: (narrow ? -2 + Math.random() * 9 : 3 + Math.random() * 11) ,
        y: (Math.random() - 0.5) * (narrow ? 16 : 11),
        z: (Math.random() - 0.5) * 8,
        s,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        sp: 0.15 + Math.random() * 0.45,
        ph: Math.random() * 6.28,
      };
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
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

    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const t = clock.getElapsedTime();
      const scroll = window.scrollY / window.innerHeight;
      data.forEach((d, i) => {
        dummy.position.set(d.x, d.y + Math.sin(t * d.sp + d.ph) * 0.6 - scroll * 3 * d.s, d.z);
        dummy.rotation.set(d.rx + t * d.sp, d.ry + t * d.sp * 0.7, 0);
        dummy.scale.setScalar(d.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.05;
      camera.position.y += (-mouse.y * 0.8 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      geo.dispose();
      mat.dispose();
      mesh.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mount} aria-hidden className="absolute inset-0" />;
};

export default HeroCoins;
