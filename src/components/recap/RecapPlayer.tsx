import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { Recap } from "@/lib/recap";
import { holeScale, shapeClip } from "@/lib/spaceMorph";
import { INK } from "./parts";
import { ShareSlide } from "./ShareSlide";
import { slidesOf, type SlideDef } from "./slides";

const SLIDE_MS = 9000;
const iconButton = "grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-current/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current";

/** Recap em tela cheia: toque avança, segurar pausa, setas e arrastar também funcionam. */
export const RecapPlayer = ({ recap, name, sample, onClose }: { recap: Recap; name: string; sample?: boolean; onClose: () => void }) => {
  const still = useReducedMotion();
  const slides = useMemo(() => slidesOf(recap, name, <ShareSlide recap={recap} name={name} />), [recap, name]);
  const [{ at, from }, setPos] = useState<{ at: number; from: number | null }>({ at: 0, from: null });
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const last = at === slides.length - 1;
  const now = slides[at];

  const go = useCallback((by: number) => setPos((p) => {
    const next = Math.max(0, Math.min(slides.length - 1, p.at + by));
    return next === p.at ? p : { at: next, from: p.at };
  }), [slides.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && !(e.target as HTMLElement).closest?.("button")) { e.preventDefault(); setStopped((s) => !s); }
    };
    const hide = () => setHeld(document.hidden);
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide); document.body.style.overflow = before; };
  }, [go, onClose]);

  const paused = stopped || held;
  return (
    <div role="dialog" aria-modal="true" aria-label={`Recap de ${recap.year}`} className="fixed inset-0 z-[80] touch-pan-y select-none overflow-hidden" style={{ containerType: "size", background: INK, fontFamily: "Outfit, Figtree, system-ui, sans-serif" }}
      onPointerDown={(e) => { if (e.button || (e.target as HTMLElement).closest("button")) return; press.current = { x: e.clientX, y: e.clientY, t: Date.now() }; setHeld(true); }}
      onPointerCancel={() => { press.current = null; setHeld(false); }}
      onPointerUp={(e) => {
        const p = press.current; press.current = null; setHeld(false);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) return go(dx < 0 ? 1 : -1);
        if (Date.now() - p.t < 280 && Math.hypot(dx, dy) < 14) go(e.clientX < window.innerWidth * 0.3 ? -1 : 1);
      }}>
      <style>{"@keyframes recap-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}"}</style>
      {from != null && <Layer key={slides[from].key} slide={slides[from]} still />}
      <Layer key={now.key} slide={now} still={!!still || from == null} onIn={() => setPos((p) => (p.from == null ? p : { ...p, from: null }))} />

      <div className="absolute inset-x-0 top-0 z-20 px-[max(14px,2cqw)] pt-[max(12px,env(safe-area-inset-top))] transition-colors duration-500" style={{ color: now.fg }}>
        <div className="flex gap-1.5" aria-hidden>
          {slides.map((s, i) => (
            <span key={s.key} className="relative h-1 flex-1 overflow-hidden rounded-full">
              <span className="absolute inset-0 bg-current opacity-25" />
              {i < at || (i === at && (last || still)) ? <span className="absolute inset-0 bg-current" /> : i === at ? (
                <span className="absolute inset-0 origin-left bg-current" style={{ animation: `recap-bar ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={() => go(1)} />
              ) : null}
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-end">
          {sample && <span className="mr-auto rounded-full border border-current px-3 py-1 text-[13px] font-semibold">Prévia com dados de exemplo</span>}
          {!last && !still && <button type="button" className={iconButton} aria-label={stopped ? "Continuar" : "Pausar"} onClick={() => setStopped((s) => !s)}>{stopped ? <Play className="h-5 w-5" fill="currentColor" /> : <Pause className="h-5 w-5" fill="currentColor" />}</button>}
          <button type="button" className={iconButton} aria-label="Fechar o recap" onClick={onClose}><X className="h-6 w-6" /></button>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-3 top-1/2 z-20 hidden -translate-y-1/2 justify-between md:flex [&>button]:pointer-events-auto" style={{ color: now.fg }}>
        <button type="button" className={iconButton} style={{ visibility: at ? "visible" : "hidden" }} aria-label="Tela anterior" onClick={() => go(-1)}><ChevronLeft className="h-7 w-7" /></button>
        <button type="button" className={iconButton} style={{ visibility: last ? "hidden" : "visible" }} aria-label="Próxima tela" onClick={() => go(1)}><ChevronRight className="h-7 w-7" /></button>
      </div>
      <p className="sr-only" aria-live="polite">{`${now.label}, ${at + 1} de ${slides.length}`}</p>
    </div>
  );
};

/** Uma tela. Entra crescendo de dentro da estrela da logo (ou do coração, no Couple). */
const Layer = ({ slide, still, onIn }: { slide: SlideDef; still: boolean; onIn?: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onIn);
  done.current = onIn;
  useEffect(() => {
    const el = ref.current;
    if (!el || still) { done.current?.(); return; }
    const [w, h] = [el.clientWidth, el.clientHeight];
    const shape = slide.shape ?? "star";
    const run = animate(0, holeScale(shape, w, h), { duration: 0.7, ease: [0.6, 0, 0.5, 0.35], onUpdate: (s) => { el.style.clipPath = shapeClip(shape, s, w, h); }, onComplete: () => { el.style.clipPath = "none"; done.current?.(); } });
    return () => { run.stop(); el.style.clipPath = "none"; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={ref} className="absolute inset-0 overflow-hidden" style={{ background: slide.bg, color: slide.fg, clipPath: still ? undefined : "circle(0px)" }}>{slide.view}</div>;
};
