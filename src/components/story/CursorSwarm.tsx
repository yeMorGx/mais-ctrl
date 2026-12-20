import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DEEP, INK, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

/* Peças do painel (prints reais do app, dados de exemplo) e onde cada uma encaixa, em % do quadro 2.4:1 */
const PIECES = [
  { id: "ov", img: "/landing/d-overview.webp", x: 2, y: 4, w: 60, from: [-70, -40], who: "Emily", note: "set up the dashboard", color: "#1FD18A" },
  { id: "ch", img: "/landing/d-chart.webp", x: 64, y: 4, w: 34, from: [140, -50], who: "Jake", note: "found the priciest month", color: "#FF5B3A" },
  { id: "so", img: "/landing/d-sources.webp", x: 64, y: 31, w: 34, from: [150, 60], who: "Sofia", note: "saw where the card bill goes", color: "#7C9CFF" },
  { id: "bi", img: "/landing/d-bills.webp", x: 64, y: 54, w: 34, from: [-60, 130], who: "Marcus", note: "cut $27 a month", color: "#F5B83D" },
];
const EXTRA = [
  { who: "Chloe", note: "split Spotify", color: "#E879F9", path: [[20, 110], [40, 70], [28, 92]] },
  { who: "Ryan", note: "paid installment 4 of 12", color: "#5EEAD4", path: [[110, 100], [80, 88], [92, 95]] },
];

const Arrow = ({ color }: { color: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
    <path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill={color} stroke="#0B100E" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

const Cursor = ({ cls, color, who, note }: { cls: string; color: string; who: string; note: string }) => (
  <div className={`${cls} pointer-events-none absolute left-0 top-0 z-30 will-change-transform`}>
    <Arrow color={color} />
    <span className="ml-4 -mt-1 inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold shadow-lg" style={{ background: color, color: INK }}>
      {who} <span className="font-normal opacity-75">· {note}</span>
    </span>
  </div>
);

export const CursorSwarm = () => {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const board = el.querySelector<HTMLElement>(".cs-board")!;
      const W = () => board.clientWidth;
      const H = () => board.clientHeight;
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: el, start: "top top", end: "+=260%", scrub: 1, pin: ".cs-pin", invalidateOnRefresh: true },
      });
      PIECES.forEach((p, i) => {
        const piece = `.cs-p-${p.id}`;
        const cur = `.cs-c-${p.id}`;
        const sx = () => (p.from[0] / 100) * W();
        const sy = () => (p.from[1] / 100) * H();
        gsap.set(piece, { x: () => ((p.from[0] - p.x) / 100) * W(), y: () => ((p.from[1] - p.y) / 100) * H(), rotate: (i % 2 ? 1 : -1) * 8, opacity: 0.0 });
        gsap.set(cur, { x: () => sx() + 40, y: () => sy() + 30 });
        const t0 = i * 0.9;
        tl.to(piece, { opacity: 1, duration: 0.2 }, t0)
          .to([piece], { x: 0, y: 0, rotate: 0, duration: 1.2 }, t0 + 0.1)
          .to(cur, { x: () => (p.x / 100) * W() + 40, y: () => (p.y / 100) * H() + 30, duration: 1.2 }, t0 + 0.1)
          .to(cur, { x: () => ((p.x + p.w * 0.7) / 100) * W(), y: () => ((p.y + 6) / 100) * H() + 60, duration: 0.6 }, t0 + 1.3);
      });
      EXTRA.forEach((c, i) => {
        const cur = `.cs-e-${i}`;
        gsap.set(cur, { x: () => (c.path[0][0] / 100) * W(), y: () => (c.path[0][1] / 100) * H() });
        c.path.slice(1).forEach((pt, k) => {
          tl.to(cur, { x: () => (pt[0] / 100) * W(), y: () => (pt[1] / 100) * H(), duration: 1.3 }, 0.6 + k * 1.6 + i * 0.4);
        });
      });
      tl.addLabel("exit", ">+0.1");
      tl.to(".cs-done", { autoAlpha: 1, y: 0, duration: 0.4 }, ">-0.2");
      // no fim, cada cursor sai da tela por um lado
      const all = [...PIECES.map((p) => `.cs-c-${p.id}`), ...EXTRA.map((_, i) => `.cs-e-${i}`)];
      all.forEach((sel, i) => {
        const left = i % 2 === 0;
        tl.to(sel, { x: () => (left ? -0.35 : 1.35) * W(), y: () => (0.1 + (i % 3) * 0.4) * H(), duration: 1.1, ease: "power2.in" }, `exit+=${i * 0.08}`);
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="overflow-hidden" style={{ background: PAPER, color: INK, ...sans }}>
      <div className="cs-pin flex h-screen flex-col justify-center overflow-hidden px-10">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mb-8 flex items-end justify-between gap-8">
            <h2 className="max-w-2xl text-[clamp(2.2rem,4.4vw,4.2rem)] leading-none tracking-[-0.02em]" style={serif}>
              Every entry <span style={{ color: DEEP, fontStyle: "italic" }}>becomes a dashboard.</span>
            </h2>
            <p className="cs-done invisible max-w-xs translate-y-4 text-[15px] leading-relaxed" style={{ color: "rgba(11,16,14,.65)" }}>
              Dashboard ready. These are real +Ctrl screenshots with sample data. The names are made up too.
            </p>
          </div>
          <div className="relative">
            <div className="flex items-center gap-2 rounded-t-2xl px-4 py-3" style={{ background: "#1a1d1c" }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />)}
              <span className="mx-auto rounded-md px-24 py-1 text-xs" style={{ background: "#0e100f", color: "rgba(244,241,234,.5)" }}>maisctrl.com/dashboard</span>
            </div>
            <div className="cs-board relative w-full overflow-visible rounded-b-2xl" style={{ aspectRatio: "2.4 / 1", background: "#0f1110" }}>
              {PIECES.map((p) => (
                <img key={p.id} src={p.img} alt="" draggable={false}
                  className={`cs-p-${p.id} absolute rounded-xl shadow-[0_30px_60px_-25px_rgba(0,0,0,.6)] ring-1 ring-white/10`}
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%` }} />
              ))}
              {PIECES.map((p) => <Cursor key={p.id} cls={`cs-c-${p.id}`} color={p.color} who={p.who} note={p.note} />)}
              {EXTRA.map((c, i) => <Cursor key={c.who} cls={`cs-e-${i}`} color={c.color} who={c.who} note={c.note} />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
