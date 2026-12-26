import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { HALF, holeClip, holeScale, PIECES, piecePath } from "@/lib/spaceMorph";
import type { Space } from "@/components/dashboard/shell/sections";
import { CORAL } from "./CoupleLove";

const WHITE = "#F5F3EF";
const OUT = [0.22, 1, 0.36, 1] as const;
const INOUT = [0.65, 0, 0.35, 1] as const;
/** Se os dados demorarem mais que isso, abre assim mesmo e a tela mostra o próprio carregamento. */
const MAX_WAIT_MS = 3000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Tela de passagem entre os espaços. Para o Couple a logo vira coração; na volta o coração vira logo. Entre Meu espaço e Negócio a logo só gira.
 * `onCover` troca o conteúdo com a tela já coberta; `onDone` avisa que terminou.
 */
export const SpaceTransition = ({ to, from, onCover, onOpen, onDone }: { to: Space | null; /** Espaço de onde a pessoa saiu. */ from: Space; onCover: (s: Space) => void; /** A tela nova começa a aparecer. */ onOpen: () => void; onDone: () => void }) => {
  // Guarda onde foi o último toque: a tela de passagem se abre a partir do botão.
  const tap = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const save = (e: PointerEvent) => { tap.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("pointerdown", save, true);
    return () => window.removeEventListener("pointerdown", save, true);
  }, []);
  return to ? createPortal(<Curtain key={to} to={to} was={from} from={tap.current} onCover={onCover} onOpen={onOpen} onDone={onDone} />, document.body) : null;
};

const Curtain = ({ to, was, from, onCover, onOpen, onDone }: { to: Space; was: Space; from: { x: number; y: number } | null; onCover: (s: Space) => void; onOpen: () => void; onDone: () => void }) => {
  const still = useReducedMotion();
  const qc = useQueryClient();
  const love = to === "couple";
  // A tela já trocou quando a passagem termina: vale o espaço de quando ela começou.
  const [start] = useState(was === "couple" ? 1 : 0), end = love ? 1 : 0;
  const root = useRef<HTMLDivElement>(null);
  const calls = useRef({ onCover, onOpen, onDone });
  calls.current = { onCover, onOpen, onDone };

  const shape = useMotionValue(still ? end : start); // 0 = logo, 1 = coração
  const turn = useMotionValue(love && !still ? -90 : 0);
  const size = useMotionValue(still ? 1 : 0.6);
  const seen = useMotionValue(still ? 1 : 0);
  const burst = useMotionValue(0);
  const color = useTransform(shape, [0, 1], [WHITE, CORAL]);
  const seam = useTransform(shape, [0.6, 1], [0, 1.1]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let off = false;
    const running: { stop: () => void }[] = [];
    const play = <T extends { stop: () => void }>(a: T) => { running.push(a); return a; };
    const ready = async () => {
      const limit = Date.now() + MAX_WAIT_MS;
      while (!off && Date.now() < limit && qc.isFetching({ predicate: (q) => /^(couple|business)/.test(String(q.queryKey[0])) && q.state.data === undefined })) await sleep(60);
    };

    (async () => {
      const [w, h] = [window.innerWidth, window.innerHeight];
      if (still) {
        await play(animate(el, { opacity: [0, 1] }, { duration: 0.15 }));
        if (off) return;
        calls.current.onCover(to);
        await sleep(350); await ready();
        if (off) return;
        calls.current.onOpen();
        await play(animate(el, { opacity: 0 }, { duration: 0.2 }));
        if (!off) calls.current.onDone();
        return;
      }

      // 1. Cobre a tela a partir do botão tocado.
      const { x, y } = from ?? { x: w / 2, y: h / 2 };
      const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
      play(animate(seen, 1, { delay: 0.12, duration: 0.25 }));
      play(animate(size, 1, { delay: 0.12, duration: 0.45, ease: OUT }));
      await play(animate(0, far, { duration: 0.42, ease: INOUT, onUpdate: (r) => { el.style.clipPath = `circle(${r}px at ${x}px ${y}px)`; } }));
      if (off) return;
      el.style.clipPath = "none";
      calls.current.onCover(to);

      // 2. Logo ↔ coração.
      play(animate(turn, love ? 0 : 90, { duration: 0.7, ease: INOUT }));
      play(animate(size, [1, 0.86, 1.06, 1], { duration: 0.8, times: [0, 0.45, 0.82, 1], ease: "easeInOut" }));
      await play(animate(shape, end, { duration: 0.7, ease: INOUT }));
      if (off) return;

      // 3. O coração bate enquanto os dados chegam.
      const loaded = ready();
      if (love) {
        play(animate(burst, 1, { duration: 0.75, ease: OUT }));
        await play(animate(size, [1, 1.16, 1, 1.1, 1], { duration: 0.55, ease: "easeInOut" }));
        let done = false;
        loaded.then(() => { done = true; });
        await Promise.resolve();
        while (!off && !done) await play(animate(size, [1, 1.12, 1], { duration: 0.6, ease: "easeInOut" }));
      } else await Promise.all([loaded, sleep(160)]);
      if (off) return;

      // 4. A forma do meio se abre e mostra a tela nova.
      const hole = love ? "heart" : "star";
      const [W, H] = [window.innerWidth, window.innerHeight];
      el.style.pointerEvents = "none";
      calls.current.onOpen();
      await play(animate(0, holeScale(hole, W, H), { duration: 0.65, ease: [0.7, 0, 0.7, 0.2], onUpdate: (s) => { el.style.clipPath = holeClip(hole, s, W, H); } }));
      if (!off) calls.current.onDone();
    })();
    return () => { off = true; running.forEach((a) => a.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={root} role="status" className="fixed inset-0 z-[90] grid place-items-center overflow-hidden"
      style={{ clipPath: still ? undefined : "circle(0px at 50% 50%)", opacity: still ? 0 : 1, background: "#0a0a0a" }}>
      <motion.div className="relative h-28 w-28 sm:h-32 sm:w-32" style={{ opacity: seen }}>
        {love && HEARTS.map((a) => <Spark key={a} angle={a} p={burst} />)}
        <motion.svg viewBox={`${-HALF - 3} ${-HALF - 3} ${2 * HALF + 6} ${2 * HALF + 6}`} className="h-full w-full overflow-visible" style={{ rotate: turn, scale: size }} aria-hidden>
          {PIECES.map((k) => <Piece key={k.join()} piece={k} p={shape} color={color} seam={seam} />)}
        </motion.svg>
      </motion.div>
      <motion.p className="absolute left-0 right-0 top-[calc(50%+92px)] text-center text-[15px] font-medium text-white/75" style={{ opacity: seen }}>
        {love ? "Abrindo o Couple" : to === "business" ? "Abrindo o Negócio" : "Voltando ao Meu espaço"}
      </motion.p>
    </div>
  );
};

/** Um dos 4 pedaços. O contorno da mesma cor só fecha a emenda quando o coração está inteiro. */
const Piece = ({ piece, p, color, seam }: { piece: (typeof PIECES)[number]; p: MotionValue<number>; color: MotionValue<string>; seam: MotionValue<number> }) => {
  const d = useTransform(p, (v) => piecePath(piece, v));
  return <motion.path d={d} fill={color} stroke={color} strokeWidth={seam} strokeLinejoin="round" />;
};

const HEARTS = [0, 45, 90, 135, 180, 225, 270, 315];
/** Coraçõezinhos que saem quando o coração se forma. */
const Spark = ({ angle, p }: { angle: number; p: MotionValue<number> }) => {
  const far = angle % 90 ? 78 : 98;
  const x = useTransform(p, (v) => Math.sin((angle * Math.PI) / 180) * (40 + far * v));
  const y = useTransform(p, (v) => -Math.cos((angle * Math.PI) / 180) * (40 + far * v));
  const opacity = useTransform(p, [0, 0.1, 0.55, 1], [0, 1, 0.8, 0]);
  const scale = useTransform(p, [0, 0.3, 1], [0.3, 1, 0.5]);
  return (
    <motion.svg viewBox="-28 -28 56 56" className="absolute left-1/2 top-1/2 -ml-[7px] -mt-[7px] h-3.5 w-3.5" style={{ x, y, opacity, scale }} aria-hidden>
      {PIECES.map((k) => <path key={k.join()} d={piecePath(k, 1)} fill={CORAL} stroke={CORAL} strokeWidth={1.1} />)}
    </motion.svg>
  );
};
