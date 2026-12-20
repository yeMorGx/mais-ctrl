import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
import { Link } from "react-router-dom";
import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, ArrowUpRight, Bell, Check, Download, Heart, Sparkles, Users } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { BrandBadge } from "./brands";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import { money } from "@/lib/money";
import { PREMIUM_ANNUAL, PREMIUM_MONTHLY } from "@/lib/plans";

/* ------------------------------------------------------------------ */
/*  Tokens (escopo só desta página, não mexem no tema do app)          */
/* ------------------------------------------------------------------ */
export const INK = "#0B100E";
export const PAPER = "#F4F1EA";
export const MINT = "#1FD18A";
export const DEEP = "#0C3B2C";
export const CORAL = "#FF5B3A";

export const serif = { fontFamily: "'Instrument Serif', Georgia, serif" } as const;
export const sans = { fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" } as const;

/** Formata em dólar (nome antigo mantido para os imports da landing). */
export const brl = money;

/* Valores ilustrativos, só pra contar a história (preços comuns nos EUA). */
export const SUBS = [
  { name: "Netflix", day: "03", value: 17.99 },
  { name: "Spotify", day: "05", value: 11.99 },
  { name: "Gym", day: "08", value: 49.99 },
  { name: "iCloud+", day: "10", value: 2.99 },
  { name: "Meditation app", day: "14", value: 12.99 },
  { name: "YouTube Premium", day: "17", value: 13.99 },
  { name: "Delivery membership", day: "21", value: 9.99 },
  { name: "Course you never finished", day: "26", value: 29.99 },
];
export const SUBS_TOTAL = SUBS.reduce((s, x) => s + x.value, 0);

export const ease = [0.22, 1, 0.36, 1] as const;

export const Reveal = ({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 36 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.9, delay, ease }}
    >
      {children}
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/*  Navegação                                                          */
/* ------------------------------------------------------------------ */
export const Nav = () => (
  <>
    <Link
      to="/"
      className="fixed left-5 top-4 z-50 flex items-center gap-2 text-white mix-blend-difference md:left-10"
      style={sans}
    >
      <LogoMark className="h-7 w-7" />
      <span className="text-lg font-semibold tracking-tight">MaisCtrl</span>
    </Link>
    <Link
      to="/auth"
      className="fixed right-44 top-4 z-50 hidden px-4 py-2.5 text-sm font-medium text-white mix-blend-difference sm:block md:right-52"
      style={sans}
    >
      Log in
    </Link>
    <Link
      to="/comecar"
      className="fixed right-5 top-4 z-50 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.03] md:right-10"
      style={{ background: MINT, color: INK, ...sans }}
    >
      Start free
    </Link>
  </>
);

/* ------------------------------------------------------------------ */
/*  Preços (valores reais do checkout)                                 */
/* ------------------------------------------------------------------ */
export const Pricing = () => {
  const monthly = PREMIUM_MONTHLY;
  const annualTotal = PREMIUM_ANNUAL;
  const savePct = Math.round((1 - annualTotal / (monthly * 12)) * 100);
  const plans = [
    {
      name: "Free",
      price: brl(0).replace(/\.00$/, ""),
      per: "forever",
      items: ["Up to 5 subscriptions", "Renewal alerts", "Monthly dashboard"],
      cta: "Create free account",
      hot: false,
    },
    {
      name: "Premium yearly",
      price: brl(annualTotal / 12),
      per: `per month · ${brl(annualTotal)} billed yearly`,
      items: [
        "Unlimited subscriptions",
        "+Share and +Couple",
        "Ctrl AI",
        "PDF and Excel reports",
        "3-day free trial",
      ],
      cta: "Start 3-day free trial",
      hot: true,
      tag: `${savePct}% less than monthly`,
    },
    {
      name: "Premium monthly",
      price: brl(monthly),
      per: "per month",
      items: ["Everything in Premium", "Cancel anytime"],
      cta: "Go monthly",
      hot: false,
    },
  ];
  return (
    <section id="planos" className="px-5 py-32 md:px-10 md:py-40" style={{ background: PAPER, color: INK, ...sans }}>
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <h2 className="max-w-2xl text-[clamp(2.2rem,5vw,4.6rem)] leading-none tracking-[-0.02em]" style={serif}>
            Free to start. Premium when you need more.
          </h2>
        </Reveal>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.07}>
              <SpotlightCard
                theme={p.hot ? "dark" : "light"}
                spotlightColor={p.hot ? "rgba(31,209,138,.35)" : "rgba(12,59,44,.18)"}
                className="flex h-full flex-col rounded-3xl p-8"
                style={{
                  background: p.hot ? INK : "transparent",
                  color: p.hot ? PAPER : INK,
                  border: p.hot ? "none" : "1px solid rgba(11,16,14,.16)",
                }}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{p.name}</p>
                  {p.hot && (
                    <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: MINT, color: INK }}>
                      {p.tag}
                    </span>
                  )}
                </div>
                <p className="mt-8 text-6xl tabular-nums tracking-tight" style={serif}>
                  {p.price}
                </p>
                <p className="mt-1 text-sm" style={{ opacity: 0.6 }}>
                  {p.per}
                </p>
                <ul className="mt-8 flex-1 space-y-3 text-[15px]">
                  {p.items.map((it) => (
                    <li key={it} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: p.hot ? MINT : DEEP }} />
                      {it}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/comecar"
                  className="mt-10 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
                  style={
                    p.hot
                      ? { background: MINT, color: INK }
                      : { border: "1px solid rgba(11,16,14,.25)" }
                  }
                >
                  {p.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

/** Roda cb quando a tela de carregamento do index.html começa a subir (ou já, se ela não existe). */
export const afterPreloader = (cb: () => void) => {
  const pl = document.getElementById("pl");
  if (!pl || pl.classList.contains("pl-out")) return cb();
  window.addEventListener("preloader:done", () => setTimeout(cb, 250), { once: true });
};

export const useSmoothScroll = () => {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // recarregar no meio da página deixava o navegador restaurar a rolagem antes das seções fixadas
    // calcularem a posição: a landing sempre começa do topo
    ScrollTrigger.clearScrollMemory("manual");
    window.scrollTo(0, 0);
    const lenis = new Lenis({ lerp: 0.1 });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    if (document.getElementById("pl")) {
      lenis.stop();
      afterPreloader(() => lenis.start());
    }
    lenis.on("scroll", ScrollTrigger.update);
    // as seções fixadas (pin) calculam a posição na montagem; se imagens ou fontes mudam a altura
    // da página depois disso, recalcula pra uma seção não grudar por cima da anterior
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    window.addEventListener("preloader:done", refresh);
    document.fonts?.ready.then(refresh);
    let last = document.body.scrollHeight;
    let rt: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - last) < 2) return;
      last = h;
      clearTimeout(rt);
      rt = setTimeout(refresh, 150);
    });
    ro.observe(document.body);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.removeEventListener("load", refresh);
      window.removeEventListener("preloader:done", refresh);
      ro.disconnect();
      clearTimeout(rt);
    };
  }, []);
};
