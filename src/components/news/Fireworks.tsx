import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type Sky = { burst: (x?: number, y?: number) => void };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number };
const COLORS = ["#FFD9A0", "#FFF4DC", "#FF9E5E", "#1FD18A", "#FF8E78"];

/** Fogos desenhados por cima da foto. `burst` recebe o ponto em pixels; sem ponto, escolhe um lugar no alto. */
export const Fireworks = forwardRef<Sky, { className?: string }>(({ className }, ref) => {
  const canvas = useRef<HTMLCanvasElement>(null), sparks = useRef<Spark[]>([]), frame = useRef(0), last = useRef(0);

  const draw = (now: number) => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dt = Math.min(0.04, (now - last.current) / 1000), ratio = el.width / Math.max(1, el.clientWidth);
    last.current = now;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, el.clientWidth, el.clientHeight);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    sparks.current = sparks.current.filter((s) => (s.life += dt) < s.max);
    for (const s of sparks.current) {
      const drag = Math.exp(-2.1 * dt);
      s.vx *= drag; s.vy = s.vy * drag + 70 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - (s.life / s.max) ** 2);
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    frame.current = sparks.current.length ? requestAnimationFrame(draw) : 0;
  };

  useImperativeHandle(ref, () => ({
    burst: (x, y) => {
      const el = canvas.current;
      if (!el) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) { el.width = Math.round(w * ratio); el.height = Math.round(h * ratio); }
      const cx = x ?? w * (0.18 + Math.random() * 0.64), cy = y ?? h * (0.1 + Math.random() * 0.34), main = COLORS[Math.floor(Math.random() * COLORS.length)];
      for (let i = 0; i < 64; i++) {
        const angle = (i / 64) * Math.PI * 2 + Math.random() * 0.12, speed = (i % 3 ? 250 : 150) * (0.8 + Math.random() * 0.4);
        sparks.current.push({ x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0, max: 1.1 + Math.random() * 0.7, color: i % 5 ? main : "#FFF4DC", size: i % 3 ? 1.6 : 2.3 });
      }
      // Muitos toques seguidos não travam o aparelho.
      if (sparks.current.length > 900) sparks.current.splice(0, sparks.current.length - 900);
      if (!frame.current) { last.current = performance.now(); frame.current = requestAnimationFrame(draw); }
    },
  }));
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return <canvas ref={canvas} aria-hidden className={className} />;
});
Fireworks.displayName = "Fireworks";
