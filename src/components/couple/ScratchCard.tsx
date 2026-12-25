import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion } from "framer-motion";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import type { Drawn } from "@/lib/coupleLife";
import { HeartsBurst } from "./gift";
import { Picture } from "./scenes";

/** Quanto precisa raspar para revelar o resto sozinho. */
const ENOUGH = 0.42;

/** Raspadinha: o encontro sorteado fica embaixo da tinta. Dá para raspar com o dedo, o mouse ou usar o botão. */
export const ScratchCard = ({ card, photo, onReveal }: { card: Drawn; photo: string | null; onReveal: () => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d", { willReadFrequently: true });
    if (!c || !g) return;
    const k = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    c.width = w * k; c.height = h * k; g.scale(k, k);
    const paint = g.createLinearGradient(0, 0, w, h);
    ["#C9574A", "#FF8E78", "#F7B5A6", "#FF8E78", "#B8473B"].forEach((color, i) => paint.addColorStop(i / 4, color));
    g.fillStyle = paint; g.fillRect(0, 0, w, h);
    // Corações miúdos na tinta, em linhas alternadas.
    g.fillStyle = "rgba(255,243,230,.34)"; g.font = "20px serif"; g.textAlign = "center";
    for (let y = 26, row = 0; y < h + 20; y += 38, row++) for (let x = row % 2 ? 24 : 0; x < w + 20; x += 48) g.fillText("♥", x, y);
    g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 46;
  }, []);

  const reveal = () => { if (!open) { setOpen(true); onReveal(); } };
  const cleared = () => {
    const c = canvas.current!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let empty = 0, all = 0;
    for (let i = 3; i < d.length; i += 4 * 97) { all++; if (d[i] < 40) empty++; }
    return empty / all;
  };
  const scratch = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current || open) return;
    const r = e.currentTarget.getBoundingClientRect(), g = e.currentTarget.getContext("2d")!;
    const p = { x: e.clientX - r.left, y: e.clientY - r.top };
    g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x + 0.1, p.y); g.stroke();
    last.current = p;
    if (++strokes.current % 8 === 0 && cleared() > ENOUGH) reveal();
  };

  return (
    <div>
      <div className="relative aspect-[1.5] w-full select-none overflow-hidden rounded-[24px] bg-[#FBF0E1] text-[#2B0B08]">
        <div className="absolute inset-0 grid grid-cols-[42%_1fr]" aria-hidden={!open}>
          <Picture kind={card.kind} seed={card.id} name={card.title} src={photo} className="h-full w-full" />
          <p className="self-center px-5 text-[1.75rem] leading-[1.05] sm:text-[2.2rem]" style={serif}>{card.title}</p>
        </div>
        <motion.canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.45 }} style={{ pointerEvents: open ? "none" : "auto" }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(); last.current = { x: e.clientX - r.left, y: e.clientY - r.top }; scratch(e); }}
          onPointerMove={scratch} onPointerUp={() => { last.current = null; if (!open && cleared() > ENOUGH) reveal(); }} onPointerCancel={() => { last.current = null; }} />
        {open && <HeartsBurst />}
      </div>
      <p className="sr-only" aria-live="polite">{open ? card.title : ""}</p>
      {!open && <div className="mt-3 flex items-center justify-between gap-3 text-[14px] text-muted-foreground"><span>Raspe para descobrir o encontro.</span><Button variant="ghost" size="sm" onClick={reveal}>Revelar</Button></div>}
    </div>
  );
};
