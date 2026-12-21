import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type PanInfo } from "framer-motion";
import type { UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { CardFace } from "./CardFace";

const VISIBLE = 4;
const SPRING = { type: "spring", stiffness: 330, damping: 30, mass: 0.9 } as const;
const OUT_MS = 230;

/** O que está em movimento: a da frente saindo de lado, ou uma de trás subindo enquanto as da frente abrem espaço. */
type Move = { type: "leave"; id: string; dir: 1 | -1 } | { type: "pick"; id: string } | null;

/**
 * Pilha de cartões no estilo da Carteira do iPhone. Tocar ou arrastar o da frente manda ele para trás;
 * tocar em um de trás puxa ele para a frente. Setas do teclado também passam.
 */
export const CardStack = ({ cards, onFront }: { cards: UserCard[]; onFront?: (card: UserCard) => void }) => {
  const reduce = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [order, setOrder] = useState<string[]>(() => cards.map((c) => c.id));
  const [move, setMove] = useState<Move>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => { ro.disconnect(); window.clearTimeout(timer.current); };
  }, []);

  // Cartão novo entra na frente; excluído sai; a ordem que a pessoa deixou continua.
  const deck = useMemo(() => {
    const ids = new Set(cards.map((c) => c.id));
    const kept = order.filter((id) => ids.has(id));
    return [...cards.map((c) => c.id).filter((id) => !kept.includes(id)), ...kept];
  }, [cards, order]);

  // Durante o movimento a informação embaixo já é a do próximo cartão.
  const nextFront = move?.type === "leave" ? deck[1] : move?.type === "pick" ? move.id : deck[0];
  const front = cards.find((c) => c.id === nextFront);
  const notify = useRef(onFront);
  notify.current = onFront;
  useEffect(() => { if (front) notify.current?.(front); }, [front]);

  const run = (m: NonNullable<Move>, next: string[]) => {
    if (move) return;
    if (reduce) { setOrder(next); return; }
    setMove(m);
    timer.current = window.setTimeout(() => { setOrder(next); setMove(null); }, OUT_MS);
  };
  const sendBack = (dir: 1 | -1 = 1) => {
    if (deck.length > 1) run({ type: "leave", id: deck[0], dir }, [...deck.slice(1), deck[0]]);
  };
  const pick = (id: string) => { if (id !== deck[0]) run({ type: "pick", id }, [id, ...deck.filter((x) => x !== id)]); };

  const height = width / 1.586;
  const peek = width * 0.135;
  const layers = Math.min(deck.length, VISIBLE);

  return (
    <div>
      <div
        ref={box}
        role="group"
        aria-label="Seus cartões"
        className="relative"
        style={{ height: height + (layers - 1) * peek, perspective: 1100 }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); sendBack(1); }
          if ((e.key === "ArrowLeft" || e.key === "ArrowUp") && deck.length > 1) { e.preventDefault(); pick(deck[deck.length - 1]); }
        }}
      >
        {width > 0 && cards.map((card) => {
          const at = deck.indexOf(card.id);
          let slot = at;
          let pose: Pose = "rest";
          if (move?.type === "leave") {
            if (card.id === move.id) pose = "leave"; else slot = at - 1;
          } else if (move?.type === "pick") {
            const target = deck.indexOf(move.id);
            if (card.id === move.id) pose = "rise"; else if (at < target) pose = "part";
          }
          return (
            <StackCard key={card.id} card={card} slot={slot} z={100 - at} pose={pose} dir={move?.type === "leave" ? move.dir : 1}
              width={width} height={height} peek={peek} base={(layers - 1) * peek} isFront={at === 0} many={deck.length > 1} reduce={reduce}
              onPress={() => (at === 0 ? sendBack(1) : pick(card.id))} onSwipe={sendBack} />
          );
        })}
      </div>

      {cards.length > 1 && (
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {cards.map((c) => (
            <motion.span key={c.id} className="h-1.5 rounded-full bg-foreground" initial={false}
              animate={{ width: c.id === nextFront ? 18 : 6, opacity: c.id === nextFront ? 0.9 : 0.22 }} transition={SPRING} />
          ))}
        </div>
      )}
    </div>
  );
};

type Pose = "rest" | "leave" | "rise" | "part";

const StackCard = ({ card, slot, z, pose, dir, width, height, peek, base, isFront, many, reduce, onPress, onSwipe }: {
  card: UserCard; slot: number; z: number; pose: Pose; dir: 1 | -1; width: number; height: number; peek: number; base: number;
  isFront: boolean; many: boolean; reduce: boolean; onPress: () => void; onSwipe: (dir: 1 | -1) => void;
}) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-width, width], [-10, 10]);

  // inclinação e brilho que acompanham o mouse, só no cartão da frente
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateY = useSpring(useTransform(px, [0, 1], [-9, 9]), { stiffness: 220, damping: 22 });
  const rotateX = useSpring(useTransform(py, [0, 1], [7, -7]), { stiffness: 220, damping: 22 });
  const gx = useTransform(px, [0, 1], [0, 100]);
  const gy = useTransform(py, [0, 1], [0, 100]);
  const shine = useMotionTemplate`radial-gradient(60% 80% at ${gx}% ${gy}%, rgb(255 255 255 / .28), transparent 70%)`;
  const tilt = isFront && !reduce;
  const track = (e: PointerEvent<HTMLDivElement>) => {
    if (!tilt || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const settle = () => { px.set(0.5); py.set(0.5); };
  useEffect(() => { if (!isFront) { px.set(0.5); py.set(0.5); } }, [isFront, px, py]);

  const hidden = slot >= VISIBLE;
  const depth = Math.min(slot, VISIBLE - 1);
  const y = base - depth * peek;
  const target = {
    rest: { x: 0, y, scale: 1 - depth * 0.045, opacity: hidden ? 0 : 1 },
    leave: { x: dir * width * 1.18, y: base - peek * 0.4, scale: 1, opacity: 1 },
    rise: { x: 0, y: y - height * 0.42, scale: 1, opacity: 1 },
    part: { x: 0, y: y + height * 0.62, scale: 1 - depth * 0.045, opacity: 1 },
  }[pose];

  return (
    <motion.div
      role="button"
      tabIndex={hidden ? -1 : 0}
      aria-hidden={hidden || undefined}
      aria-label={`${card.name}, final ${card.last4}. ${isFront ? (many ? "Passar para o próximo cartão" : "Seu cartão") : "Trazer para a frente"}`}
      className={cn("group absolute inset-x-0 top-0 outline-none", many && "cursor-pointer", hidden && "pointer-events-none")}
      style={{ x, rotate, zIndex: z, transformOrigin: "50% 0%", touchAction: "pan-y" }}
      initial={reduce ? false : { y: y + 90, opacity: 0, scale: 0.92 }}
      animate={target}
      transition={reduce ? { duration: 0 } : pose === "rest" ? { ...SPRING, opacity: { duration: 0.18 } } : { type: "tween", duration: OUT_MS / 1000, ease: [0.3, 0, 0.6, 1] }}
      drag={isFront && many && !reduce ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      dragMomentum={false}
      onDragEnd={(_, i: PanInfo) => {
        if (Math.abs(i.offset.x) > width * 0.22 || Math.abs(i.velocity.x) > 480) onSwipe((i.offset.x || i.velocity.x) > 0 ? 1 : -1);
      }}
      onTap={onPress}
      onPointerMove={track}
      onPointerLeave={settle}
    >
      <motion.div
        className="relative rounded-[5cqw] ring-offset-2 ring-offset-card group-focus-visible:ring-2 group-focus-visible:ring-primary"
        style={{ rotateX: tilt ? rotateX : 0, rotateY: tilt ? rotateY : 0, borderRadius: width * 0.05, boxShadow: "0 -6px 22px rgb(0 0 0 / .32), 0 18px 34px -14px rgb(0 0 0 / .7)" }}
        whileTap={reduce ? undefined : { scale: 0.985 }}
      >
        <CardFace card={card} />
        {tilt && <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: shine, borderRadius: width * 0.05 }} />}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ borderRadius: width * 0.05 }}
          initial={false} animate={{ opacity: pose === "rest" ? depth * 0.12 : 0 }} transition={{ duration: 0.25 }} />
      </motion.div>
    </motion.div>
  );
};
