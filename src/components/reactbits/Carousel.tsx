import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/* ══ Carousel ══════════════════════════════════════════════
   Baseado no Carousel do Bencho (MIT, bencho.dev/licence).

   Cards num anel, usados como seletor: o card da frente é o
   valor. Arrastar gira o anel, clicar num card lateral traz
   ele para a frente e clicar no card da frente expande (mostra
   o conteúdo `expanded` do item). Setas mudam o card, Enter ou
   Espaço expandem, Esc recolhe.

   Com 3 cards ou mais é um anel sem fim. Com 1 ou 2 os cards
   ficam num arco de 90° e o giro tem limite: num anel de 2 o
   segundo card ficaria escondido exatamente atrás do primeiro.

   Três movimentos, três elementos, um transform cada: o slot
   tem a posição no anel (escrita direto no DOM durante o
   arrasto), o .car-float tem a flutuação (keyframes no CSS) e
   o card tem a inclinação sob o ponteiro (molas). */

export type CarouselItem = {
  id: string;
  /* nome curto do item, lido por leitor de tela */
  label: string;
  content: ReactNode;
  /* mostrado no lugar de `content` quando o card da frente está expandido */
  expanded?: ReactNode;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (i: number, n: number) => ((i % n) + n) % n;
const out = (t: number) => 1 - (1 - t) ** 4;

/* mola por quadro: 0..100 vira rigidez e amortecimento; 50 é o ponto ajustado */
const springOf = (tune: number) => ({
  k: 0.08 + (tune / 100) * 0.16,
  d: 0.62 + (tune / 100) * 0.2,
});

function useSpring(target: number, tune = 50, instant = false) {
  const [at, setAt] = useState(target);
  const cur = useRef(target);
  const vel = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (instant) {
      cur.current = target;
      vel.current = 0;
      setAt(target);
      return;
    }
    const { k, d } = springOf(tune);
    let prev = 0;
    const tick = (t: number) => {
      /* dt em sextos de segundo: quadro perdido decai a mesma energia */
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      vel.current += (target - cur.current) * k * dt;
      vel.current *= Math.pow(d, dt);
      cur.current += vel.current * dt;
      if (Math.abs(target - cur.current) < 0.02 && Math.abs(vel.current) < 0.02) {
        cur.current = target;
        vel.current = 0;
        setAt(target);
        raf.current = 0;
        return;
      }
      setAt(cur.current);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [target, tune, instant]);

  return at;
}

const stillness = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* duração do assentamento: 0 mais lento, 100 mais rápido, 50 = 1x */
const rate = (speed: number) => 1.6 - (speed / 100) * 1.2;

/* ── medidas padrão, em px do palco sem escala ───────────── */
const CARD_W = 228;
const CARD_H = 300;
/* card da frente expandido */
const EXP_W = 300;
const EXP_H = 480;

/* Tudo o que depende do tamanho do card. O anel abre ~0,61 da
   largura do card para os lados; em telas estreitas fecha até
   ~0,37 (os laterais ficam mais atrás do da frente) antes de o
   palco começar a ser escalado, para o texto não encolher. */
const geometryOf = (cardW: number, cardH: number, expH: number) => {
  const orbitMax = Math.round(cardW * 0.61);
  const orbitMin = Math.round(cardW * 0.37);
  /* metade da largura de um card lateral em repouso (escala 0,75) */
  const sideHalf = 0.75 * (cardW / 2);
  return {
    orbitMax,
    orbitMin,
    sideHalf,
    stageW: (orbit: number) => Math.round(2 * (orbit + sideHalf) + 16),
    stageH: cardH + 72,
    stageHOpen: expH + 48,
  };
};
/* 100 = o card do fundo fica com metade do tamanho */
const DEPTH = 100;
/* quanto o card do fundo sobe, para o anel ler como visto de cima */
const LEAN = 38;
/* px de arrasto (sem escala) para girar uma posição */
const PULL = 140;
/* quanto o arremesso projeta à frente, em ms, e quantas posições pode pular */
const TOSS = 150;
const MOST = 2;
/* duração base do assentamento, em ms */
const BASE = 620;
/* resistência ao passar do fim, no arco (1 ou 2 cards) */
const RUBBER = 0.3;

/* ângulos de repouso sem padrão, e períodos de flutuação que não se dividem */
const ANGLE = [-1.6, 0.9, -0.7, 1.4, 0.6, -1.1];
const PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1];

const isRing = (n: number) => n >= 3;
const stepOf = (n: number) => (isRing(n) ? (Math.PI * 2) / n : Math.PI / 2);

type Spot = { x: number; y: number; s: number; z: number };

/* onde o card i fica, dado o giro. `f` é 1 na frente e 0 no fundo */
const spotOf = (i: number, turn: number, n: number, orbit: number): Spot => {
  const th = (i - turn) * stepOf(n);
  const f = (Math.cos(th) + 1) / 2;
  return {
    x: Math.sin(th) * orbit,
    y: -(1 - f) * LEAN,
    s: mix(1 - DEPTH / 200, 1, f),
    /* tudo é 2D, então a ordem de pintura é feita à mão */
    z: Math.round(f * 100),
  };
};

const write = (el: HTMLElement, sp: Spot, angle: number) => {
  el.style.transform = `translate(-50%, -50%) translate(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px) rotate(${angle}deg) scale(${sp.s.toFixed(4)})`;
  el.style.zIndex = String(sp.z);
};

type Props = {
  items: CarouselItem[];
  /* id do item selecionado (o da frente) */
  value: string;
  onChange: (id: string) => void;
  /* nome do seletor para leitor de tela */
  label?: string;
  /* raio dos cards, px */
  corner?: number;
  /* flutuação em repouso, 0..100 (0 = parado) */
  float?: number;
  /* quanto o card afunda sob o ponteiro, 0..100 */
  sink?: number;
  /* rapidez do assentamento, 0..100 */
  settle?: number;
  /* tamanho do card e do card expandido, px */
  cardWidth?: number;
  cardHeight?: number;
  expandedWidth?: number;
  expandedHeight?: number;
  className?: string;
};

export function Carousel({
  items,
  value,
  onChange,
  label = "Carrossel",
  corner = 24,
  float = 10,
  sink = 35,
  settle = 50,
  cardWidth = CARD_W,
  cardHeight = CARD_H,
  expandedWidth = EXP_W,
  expandedHeight = EXP_H,
  className,
}: Props) {
  const geo = geometryOf(cardWidth, cardHeight, expandedHeight);
  const { orbitMax, orbitMin, sideHalf } = geo;
  const n = items.length;
  const ring = isRing(n);
  const still = stillness();
  const uid = useId();

  const found = items.findIndex((it) => it.id === value);
  const selected = found < 0 ? 0 : found;

  const slots = useRef<(HTMLDivElement | null)[]>([]);
  /* posição contínua do anel, em passos de card. Não é estado:
     muda a cada quadro do arrasto. No anel não é limitada nem
     reduzida a 0..n, senão o card daria a volta pelo lado longo. */
  const turn = useRef(selected);
  /* para onde o anel está indo (posição inteira) */
  const aim = useRef(selected);
  const raf = useRef(0);
  const drag = useRef<{
    x0: number; t0: number; last: number; t: number; vx: number; moved: boolean; hit: number | null;
  } | null>(null);
  const [held, setHeld] = useState(false);
  const [open, setOpen] = useState(false);

  const latest = useRef({ items, value, onChange });
  useEffect(() => {
    latest.current = { items, value, onChange };
  });

  /* ── escala do palco ───────────────────────────────────── */
  const box = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [orbit, setOrbit] = useState(orbitMax);
  const scaleRef = useRef(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      const o = clamp((w - 16) / 2 - sideHalf, orbitMin, orbitMax);
      const s = Math.min(1, w / (2 * (o + sideHalf) + 16));
      scaleRef.current = s;
      setOrbit(o);
      setScale(s);
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orbitMax, orbitMin, sideHalf]);

  const paint = useCallback(() => {
    slots.current.forEach((el, i) => {
      if (el) write(el, spotOf(i, turn.current, n, orbit), ANGLE[i % ANGLE.length]);
    });
  }, [n, orbit]);

  useLayoutEffect(paint, [paint]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* ── assentamento até uma posição inteira ────────────────
     Parte de onde o anel está agora, então um segundo gesto no
     meio de um giro continua em vez de voltar. Avisa o onChange
     já no início, para a página trocar o plano sem esperar. */
  const glide = useCallback((target: number) => {
    cancelAnimationFrame(raf.current);
    const to = ring ? target : clamp(target, 0, n - 1);
    if (wrap(to, n) !== wrap(aim.current, n)) setOpen(false);
    aim.current = to;
    const { items: list, value: cur, onChange: emit } = latest.current;
    const id = list[wrap(to, n)]?.id;
    if (id !== undefined && id !== cur) emit(id);

    const from = turn.current;
    if (still || from === to) {
      turn.current = to;
      paint();
      return;
    }
    const ms = BASE * rate(clamp(settle, 0, 100));
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      turn.current = mix(from, to, out(p));
      paint();
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [ring, n, still, settle, paint]);

  /* traz o card i para a frente pelo caminho mais curto */
  const toward = useCallback((i: number) => {
    const at = Math.round(aim.current);
    let d = i - wrap(at, n);
    if (ring) {
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
    }
    glide(at + d);
  }, [n, ring, glide]);

  /* valor trocado de fora: gira até ele */
  useEffect(() => {
    if (found < 0) return;
    if (wrap(Math.round(aim.current), n) === found) return;
    toward(found);
  }, [found, n, toward]);

  /* só expande quem tem conteúdo expandido */
  const canOpen = (i: number) => latest.current.items[i]?.expanded != null;

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(raf.current);
    const hitEl = (e.target as HTMLElement).closest<HTMLElement>("[data-car-i]");
    drag.current = {
      x0: e.clientX, t0: turn.current, last: e.clientX,
      t: e.timeStamp, vx: 0, moved: false,
      hit: hitEl ? Number(hitEl.dataset.carI) : null,
    };
    setHeld(true);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
  };

  const move = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const s = scaleRef.current;
    /* o palco está escalado: 1 px na tela vale 1/s px no palco */
    const dx = (e.clientX - g.x0) / s;
    if (!g.moved && Math.abs(dx) > 4) {
      g.moved = true;
      setOpen(false);
    }
    const dt = Math.max(1, e.timeStamp - g.t);
    g.vx = (g.vx + (e.clientX - g.last) / s / dt) / 2;
    g.last = e.clientX;
    g.t = e.timeStamp;

    let t = g.t0 - dx / PULL;
    if (!ring) {
      const hi = n - 1;
      if (t < 0) t *= RUBBER;
      else if (t > hi) t = hi + (t - hi) * RUBBER;
    }
    turn.current = t;
    paint();
  };

  const up = () => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    setHeld(false);
    if (!g.moved) {
      /* toque: no card lateral traz para a frente, no da frente expande */
      const front = wrap(Math.round(aim.current), n);
      if (g.hit !== null && g.hit !== front) {
        toward(g.hit);
        return;
      }
      glide(aim.current);
      if (g.hit === front && canOpen(front)) setOpen((o) => !o);
      return;
    }
    const carry = clamp((-g.vx * TOSS) / PULL, -MOST, MOST);
    glide(Math.round(turn.current + carry));
  };

  const cancel = () => {
    if (!drag.current) return;
    drag.current = null;
    setHeld(false);
    glide(Math.round(turn.current));
  };

  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      glide(Math.round(aim.current) + (e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (canOpen(selected)) setOpen((o) => !o);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const r = clamp(corner, 0, 40);
  const stageH = open ? geo.stageHOpen : geo.stageH;

  return (
    <div
      ref={box}
      className={className ? `car-box ${className}` : "car-box"}
      style={{ height: stageH * scale }}
    >
      <div
        className="car"
        style={{ width: geo.stageW(orbit), height: stageH, transform: `translateX(-50%) scale(${scale})` }}
      >
        <div
          className="car-track"
          data-held={held}
          data-open={open}
          role="listbox"
          aria-label={label}
          aria-roledescription="carrossel"
          aria-activedescendant={`${uid}-${selected}`}
          tabIndex={0}
          onKeyDown={key}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
        >
          {items.map((item, i) => {
            const front = i === selected;
            const big = front && open;
            return (
              <div
                key={item.id}
                id={`${uid}-${i}`}
                ref={(el) => { slots.current[i] = el; }}
                className="car-slot"
                data-car-i={i}
                data-front={front}
                role="option"
                aria-selected={front}
                aria-label={big ? undefined : item.label}
                style={{ width: big ? expandedWidth : cardWidth, height: big ? expandedHeight : cardHeight }}
              >
                <div
                  className="car-float"
                  style={{
                    animationName: float <= 0 || big ? "none" : undefined,
                    animationDuration: `${PERIOD[i % PERIOD.length]}s`,
                    ["--lift" as string]: `${((clamp(float, 0, 100) / 100) * 16).toFixed(2)}px`,
                    ["--sway" as string]: `${((clamp(float, 0, 100) / 100) * 1.4).toFixed(2)}deg`,
                  }}
                >
                  <Face corner={r} sink={sink} off={held || still || big} open={big}>
                    {big && item.expanded ? item.expanded : item.content}
                  </Face>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── um card, com a pressão do ponteiro própria ────────────
   Componente por card porque a inclinação são molas, e um hook
   não pode ser chamado n vezes pelo pai. Parado, não roda loop. */
function Face({
  corner,
  sink,
  off,
  open,
  children,
}: {
  corner: number;
  sink: number;
  off: boolean;
  open: boolean;
  children: ReactNode;
}) {
  const skin = useRef<HTMLDivElement | null>(null);
  const [pt, setPt] = useState({ x: 0, y: 0 });
  const [on, setOn] = useState(false);
  const still = stillness();

  /* a mola fica na posição do ponteiro (-1..1); a rotação e os
     dois gradientes são leituras desse mesmo número */
  const live = on && !off;
  const sx = useSpring(live ? pt.x : 0, 50, still);
  const sy = useSpring(live ? pt.y : 0, 50, still);
  const lit = useSpring(live ? 1 : 0, 50, still);

  const deep = clamp(sink, 0, 100) / 100;
  const max = deep * 10;
  /* afunda, não levanta: o ponto sob o ponteiro vai para trás */
  const rx = -sy * max;
  const ry = sx * max;

  const px = ((sx + 1) / 2) * 100;
  const py = ((sy + 1) / 2) * 100;
  const dark = deep * 0.12 * lit;
  const rim = deep * 0.3 * lit;

  const track = (e: React.PointerEvent) => {
    const el = skin.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    setPt({
      x: clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1),
      y: clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1),
    });
    setOn(true);
  };

  return (
    <div
      ref={skin}
      className="car-card"
      data-open={open}
      onPointerMove={track}
      /* `out` com teste de contenção em vez de `leave`: cobre
         ponteiros que saem com relatedTarget nulo */
      onPointerOut={(e) => {
        const el = skin.current;
        const to = e.relatedTarget as Node | null;
        if (!el || !to || !el.contains(to)) setOn(false);
      }}
      onPointerCancel={() => setOn(false)}
      style={{
        borderRadius: corner,
        transform: `translateZ(${(-10 * deep * lit).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`,
      }}
    >
      <div className="car-body">{children}</div>
      <span
        className="car-sheen"
        aria-hidden="true"
        style={{
          borderRadius: corner,
          backgroundImage: /* cores do tema: sombra do afundado em --c-foreground, brilho da borda em --c-background */
          `radial-gradient(44% 36% at ${px.toFixed(1)}% ${py.toFixed(1)}%, hsl(var(--c-foreground) / ${dark.toFixed(3)}) 0%, hsl(var(--c-foreground) / 0) 100%), radial-gradient(54% 44% at ${(100 - px).toFixed(1)}% ${(100 - py).toFixed(1)}%, hsl(var(--c-background) / ${rim.toFixed(3)}) 0%, hsl(var(--c-background) / 0) 100%)`,
        }}
      />
    </div>
  );
}
