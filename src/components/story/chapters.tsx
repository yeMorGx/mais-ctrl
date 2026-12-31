import { TRIAL_DAYS } from "@/lib/planPrices";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { isEn } from "@/i18n/lang";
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

/** Preço cobrado de verdade: sempre em reais, nos dois idiomas. */
const price = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
/** Valores de exemplo da história: dólar em inglês, real em português. */
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: isEn ? "USD" : "BRL" });

/* Valores ilustrativos, só pra contar a história. */
export const SUBS = [
  { name: "Netflix", day: "03", value: isEn ? 17.99 : 55.9 },
  { name: "Spotify", day: "05", value: isEn ? 11.99 : 21.9 },
  { name: "Academia", day: "08", value: isEn ? 49.99 : 119.9 },
  { name: "iCloud+", day: "10", value: isEn ? 2.99 : 14.9 },
  { name: "App de meditação", day: "14", value: isEn ? 12.99 : 34.9 },
  { name: "YouTube +Premium", day: "17", value: isEn ? 13.99 : 24.9 },
  { name: "Clube de delivery", day: "21", value: isEn ? 9.99 : 19.9 },
  { name: "Curso que você abandonou", day: "26", value: isEn ? 29.99 : 89.9 },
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

export const Chapter = ({ n, label, dark = false }: { n: string; label: string; dark?: boolean }) => (
  <div
    className="mb-8 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em]"
    style={{ color: dark ? "rgba(244,241,234,.55)" : "rgba(11,16,14,.5)", ...sans }}
  >
    <span style={{ color: dark ? CORAL : DEEP }}>{n}</span>
    <span className="h-px w-10" style={{ background: "currentColor", opacity: 0.4 }} />
    <span>{label}</span>
  </div>
);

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
      <span className="text-lg font-semibold tracking-tight">+Ctrl</span>
    </Link>
    <Link
      to="/auth"
      className="fixed right-44 top-4 z-50 hidden px-4 py-2.5 text-sm font-medium text-white mix-blend-difference sm:block md:right-52"
      style={sans}
    >
      Entrar
    </Link>
    <LanguageSwitcher className="fixed right-[10.5rem] top-[1.3rem] z-50 text-white mix-blend-difference sm:right-64 md:right-72" />
    <Link
      to="/comecar"
      className="fixed right-5 top-4 z-50 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.03] md:right-10"
      style={{ background: MINT, color: INK, ...sans }}
    >
      Começar grátis
    </Link>
  </>
);

/* ------------------------------------------------------------------ */
/*  Capítulo 0: abertura                                               */
/* ------------------------------------------------------------------ */
export const Hero = ({ bg }: { bg?: React.ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative flex min-h-svh items-center overflow-hidden px-5 md:px-10"
      style={{ background: INK, color: PAPER, ...sans }}
    >
      <div className="pointer-events-none absolute inset-0">{bg}</div>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 top-1/3 h-184 w-184 rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle, ${DEEP} 0%, transparent 65%)`, opacity: 0.9 }}
      />
      <motion.div style={{ y, opacity }} className="relative mx-auto w-full max-w-7xl pt-24">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 1 }}
          className="mb-8 text-sm uppercase tracking-[0.25em]"
          style={{ color: "rgba(244,241,234,.55)" }}
        >
          Uma história sobre dinheiro
        </motion.p>
        <h1
          className="text-[clamp(3rem,9.5vw,9.5rem)] leading-[0.92] tracking-[-0.03em]"
          style={serif}
        >
          {["Pra onde", "foi o seu", "dinheiro?"].map((line, i) => (
            <span key={line} className="block overflow-hidden pb-2">
              <motion.span
                className="block"
                initial={{ y: "110%" }}
                animate={{ y: 0 }}
                transition={{ duration: 1.1, delay: 0.3 + i * 0.14, ease }}
                style={i === 2 ? { color: MINT, fontStyle: "italic" } : undefined}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.9, ease }}
          className="mt-10 flex max-w-xl flex-col gap-8"
        >
          <p className="text-lg leading-relaxed md:text-xl" style={{ color: "rgba(244,241,234,.72)" }}>
            Toda virada de mês a mesma cena. Role pra baixo e acompanhe um mês inteiro, dia a dia.
          </p>
          <div className="flex items-center gap-4 text-sm" style={{ color: "rgba(244,241,234,.55)" }}>
            <motion.span
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              className="inline-flex h-10 w-6 items-start justify-center rounded-full border pt-2"
              style={{ borderColor: "rgba(244,241,234,.35)" }}
            >
              <span className="h-2 w-0.5 rounded-full" style={{ background: PAPER }} />
            </motion.span>
            Role
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/*  Capítulo 1: o mês, cobrança por cobrança (scroll pinado)           */
/* ------------------------------------------------------------------ */
export const Month = () => {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [shown, setShown] = useState(reduce ? SUBS.length : 0);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const n = Math.min(SUBS.length, Math.max(0, Math.floor((p - 0.05) / 0.1)));
    setShown((prev) => (prev === n ? prev : n));
  });

  const total = SUBS.slice(0, shown).reduce((s, x) => s + x.value, 0);
  const last = shown >= SUBS.length;

  return (
    <section ref={ref} className="relative h-[420vh]" style={{ background: INK, color: PAPER, ...sans }}>
      <div className="sticky top-0 flex h-svh items-center overflow-hidden px-5 md:px-10">
        <div className="mx-auto grid w-full max-w-7xl gap-6 pt-14 md:grid-cols-[1.05fr_1fr] md:gap-16 md:pt-0">
          <div className="flex flex-col justify-center">
            <Chapter n="01" label="O mês" dark />
            <h2 className="text-[clamp(2.2rem,5.5vw,5rem)] leading-none tracking-[-0.02em]" style={serif}>
              Nada aqui é caro.
              <br />
              <span style={{ color: CORAL, fontStyle: "italic" }}>É o conjunto.</span>
            </h2>
            <p className="mt-6 hidden max-w-md text-lg leading-relaxed md:block" style={{ color: "rgba(244,241,234,.68)" }}>
              Cada assinatura entra num dia diferente, por um valor que parece pequeno. Ninguém avisa quando a soma ficou grande.
            </p>
            <div className="mt-5 md:mt-10">
              <p className="text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.5)" }}>
                Saiu da sua conta este mês
              </p>
              <p
                className="mt-2 text-[clamp(2.6rem,8vw,6.5rem)] leading-none tabular-nums tracking-[-0.03em] transition-colors duration-500"
                style={{ ...serif, color: last ? CORAL : PAPER }}
                aria-live="off"
              >
                {brl(total)}
              </p>
              <p
                className="mt-3 h-6 text-sm transition-opacity duration-500"
                style={{ opacity: last ? 1 : 0, color: "rgba(244,241,234,.7)" }}
              >
                {SUBS.length} cobranças. Você lembrava de metade.
              </p>
            </div>
          </div>

          <div className="relative flex flex-col justify-center">
            <ul className="space-y-2.5">
              {SUBS.map((s, i) => {
                const on = i < shown;
                return (
                  <motion.li
                    key={s.name}
                    initial={false}
                    animate={{ opacity: on ? 1 : 0.14, x: on ? 0 : 24 }}
                    transition={{ duration: 0.55, ease }}
                    className="flex items-center justify-between rounded-2xl border px-4 py-2.5 md:px-5 md:py-3.5"
                    style={{
                      borderColor: on ? "rgba(244,241,234,.18)" : "rgba(244,241,234,.06)",
                      background: on ? "rgba(244,241,234,.05)" : "transparent",
                    }}
                  >
                    <span className="flex items-center gap-3">
                      <BrandBadge name={s.name} size={30} />
                      <span className="w-8 text-xs tabular-nums" style={{ color: CORAL }}>
                        dia {s.day}
                      </span>
                      <span className="text-[15px] md:text-base">{s.name}</span>
                    </span>
                    <span className="tabular-nums text-[15px] md:text-base">{brl(s.value)}</span>
                  </motion.li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs" style={{ color: "rgba(244,241,234,.4)" }}>
              Valores ilustrativos.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/*  Capítulo 2: o susto                                                */
/* ------------------------------------------------------------------ */
export const Scare = () => (
  <section className="px-5 py-32 md:px-10 md:py-48" style={{ background: INK, color: PAPER, ...sans }}>
    <div className="mx-auto max-w-5xl">
      <Reveal>
        <Chapter n="02" label="O susto" dark />
      </Reveal>
      <Reveal delay={0.05}>
        <p className="text-[clamp(2rem,5vw,4.6rem)] leading-[1.05] tracking-[-0.02em]" style={serif}>
          A parcela de março. A fatura que fechou ontem. O plano anual que renovou sozinho.{" "}
          <span style={{ color: "rgba(244,241,234,.45)" }}>
            Você só descobre quando já foi.
          </span>
        </p>
      </Reveal>
      <Reveal delay={0.1} className="mt-16 grid gap-px overflow-hidden rounded-3xl border md:grid-cols-3" >
        {[
          ["Assinaturas esquecidas", "Cobram todo mês, em silêncio."],
          ["Parcelas empilhadas", "Cada uma cabe. Juntas, não."],
          ["Dívidas sem rosto", "Sem prazo na tela, sem plano na cabeça."],
        ].map(([t, d]) => (
          <div key={t} className="p-8" style={{ background: "rgba(244,241,234,.04)" }}>
            <p className="text-lg font-medium">{t}</p>
            <p className="mt-2 text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>
              {d}
            </p>
          </div>
        ))}
      </Reveal>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/*  Capítulo 3: virada (escuro → claro)                                */
/* ------------------------------------------------------------------ */
export const Turn = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const clip = useTransform(scrollYProgress, [0.1, 0.5], ["circle(0% at 50% 50%)", "circle(150% at 50% 50%)"]);
  return (
    <section ref={ref} className="relative overflow-hidden" style={{ background: INK, ...sans }}>
      <motion.div
        style={{ clipPath: clip, background: PAPER, color: INK }}
        className="flex min-h-svh items-center justify-center px-5 py-32 md:px-10"
      >
        <div className="mx-auto max-w-5xl text-center">
          <Chapter n="03" label="A virada" />
          <h2 className="text-[clamp(2.6rem,7.5vw,7.5rem)] leading-[0.95] tracking-[-0.03em]" style={serif}>
            E se você visse
            <br />
            <span style={{ color: DEEP, fontStyle: "italic" }}>tudo de uma vez?</span>
          </h2>
        </div>
      </motion.div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/*  Capítulo 4: o painel                                               */
/* ------------------------------------------------------------------ */
export const Dashboard = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);

  const bars = [38, 52, 44, 70, 58, 82, 64, 48, 40, 34, 30, 26];
  return (
    <section className="px-5 pb-32 md:px-10 md:pb-48" style={{ background: PAPER, color: INK, ...sans }}>
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Chapter n="04" label="O +Ctrl" />
          <h2 className="max-w-3xl text-[clamp(2.2rem,5.5vw,5rem)] leading-none tracking-[-0.02em]" style={serif}>
            Assinaturas, cartões, parcelas e dívidas. <span style={{ color: DEEP, fontStyle: "italic" }}>Num lugar só.</span>
          </h2>
        </Reveal>

        <div ref={ref} className="mt-16" style={{ perspective: 1400 }}>
          <motion.div
            style={{ rotateX, scale, background: INK, color: PAPER, transformOrigin: "50% 0%" }}
            className="rounded-4xl p-5 shadow-[0_60px_120px_-40px_rgba(12,59,44,.55)] md:p-8"
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm" style={{ color: "rgba(244,241,234,.6)" }}>
                Seu mês · exemplo
              </span>
              <span className="rounded-full px-3 py-1 text-xs font-medium" style={{ background: MINT, color: INK }}>
                Em dia
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
              <div className="rounded-2xl p-6" style={{ background: "rgba(244,241,234,.05)" }}>
                <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "rgba(244,241,234,.5)" }}>
                  Gasto fixo por mês
                </p>
                <p className="mt-2 text-5xl tabular-nums tracking-tight md:text-6xl" style={serif}>
                  {brl(SUBS_TOTAL)}
                </p>
                <div className="mt-8 flex h-32 items-end gap-2">
                  {bars.map((h, i) => (
                    <motion.span
                      key={i}
                      className="flex-1 rounded-t-md"
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: i * 0.05, ease }}
                      style={{ background: i > 6 ? MINT : "rgba(244,241,234,.25)" }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs" style={{ color: "rgba(244,241,234,.5)" }}>
                  Em verde, o que cai depois que você cancela o que não usa.
                </p>
              </div>
              <div className="space-y-4">
                <div className="rounded-2xl p-5" style={{ background: "rgba(244,241,234,.05)" }}>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Bell className="h-4 w-4" style={{ color: CORAL }} /> Vence em 3 dias
                  </p>
                  <p className="mt-1 text-[15px]" style={{ color: "rgba(244,241,234,.65)" }}>
                    Curso online · {brl(89.9)}
                  </p>
                  <p className="mt-3 text-xs" style={{ color: MINT }}>
                    Cancelar antes que renove
                  </p>
                </div>
                <div className="rounded-2xl p-5" style={{ background: "rgba(244,241,234,.05)" }}>
                  <p className="text-sm font-medium">Fatura do cartão</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.12)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: MINT }}
                      initial={{ width: 0 }}
                      whileInView={{ width: "62%" }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, ease }}
                    />
                  </div>
                  <p className="mt-2 text-xs" style={{ color: "rgba(244,241,234,.55)" }}>
                    62% do limite que você definiu
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/*  Capítulo 5: o que muda no dia a dia                                */
/* ------------------------------------------------------------------ */
export const FEATURES = [
  {
    icon: Bell,
    title: "Aviso antes de cobrar",
    text: "Você recebe o alerta antes do vencimento. Dá tempo de cancelar, negociar ou se preparar.",
  },
  {
    icon: Users,
    title: "+Share",
    text: "Divide assinatura com quem usa junto e mostra quanto cada um deve. Acabou o 'me passa o Pix depois'.",
  },
  {
    icon: Heart,
    title: "+Couple",
    text: "As contas da casa para dois, sem planilha e sem climão na hora de acertar.",
  },
  {
    icon: Sparkles,
    title: "Ctrl AI",
    text: "Pergunte em português, tipo 'onde dá pra cortar R$ 100?', e receba a resposta com os seus números.",
  },
];

export const Features = () => (
  <section id="recursos" className="px-5 pb-32 md:px-10 md:pb-48" style={{ background: PAPER, color: INK, ...sans }}>
    <div className="mx-auto max-w-6xl">
      <Reveal>
        <Chapter n="05" label="No dia a dia" />
      </Reveal>
      <div className="grid gap-px overflow-hidden rounded-3xl md:grid-cols-2" style={{ background: "rgba(11,16,14,.12)" }}>
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 0.06} className="group" >
            <div className="h-full p-8 transition-colors duration-500 md:p-12" style={{ background: PAPER }}>
              <f.icon className="h-7 w-7" style={{ color: DEEP }} />
              <h3 className="mt-10 text-3xl tracking-[-0.02em] md:text-4xl" style={serif}>
                {f.title}
              </h3>
              <p className="mt-3 max-w-sm text-base leading-relaxed" style={{ color: "rgba(11,16,14,.68)" }}>
                {f.text}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/*  Capítulo 6: o mês seguinte                                         */
/* ------------------------------------------------------------------ */
export const After = () => (
  <section className="px-5 py-32 md:px-10 md:py-48" style={{ background: DEEP, color: PAPER, ...sans }}>
    <div className="mx-auto max-w-5xl">
      <Reveal>
        <Chapter n="06" label="O mês seguinte" dark />
        <p className="text-[clamp(2.2rem,6vw,5.6rem)] leading-none tracking-tight" style={serif}>
          Mesmo salário. Mesma vida.
          <br />
          <span style={{ color: MINT, fontStyle: "italic" }}>Só que agora você sabe pra onde ele vai.</span>
        </p>
      </Reveal>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/*  Preços (valores reais do checkout)                                 */
/* ------------------------------------------------------------------ */
export const Pricing = () => {
  const monthly = 29.9;
  const annualTotal = 179.9;
  const savePct = Math.round((1 - annualTotal / (monthly * 12)) * 100);
  const plans = [
    {
      name: "Grátis",
      price: "R$ 0",
      per: "pra sempre",
      items: ["Até 2 assinaturas", "Alertas de vencimento", "Painel do mês"],
      cta: "Criar conta grátis",
      hot: false,
    },
    {
      name: "+Premium anual",
      price: price(annualTotal / 12),
      per: `por mês · ${price(annualTotal)} por ano`,
      items: [
        "Assinaturas ilimitadas",
        "+Share e +Couple",
        "Ctrl AI",
        "Relatórios em PDF e Excel",
        `${TRIAL_DAYS} dias grátis pra testar`,
      ],
      cta: `Testar ${TRIAL_DAYS} dias grátis`,
      hot: true,
      tag: `${savePct}% mais barato que o mensal`,
    },
    {
      name: "+Premium mensal",
      price: price(monthly),
      per: "por mês",
      items: ["Tudo do +Premium", "Cancele quando quiser"],
      cta: "Assinar mensal",
      hot: false,
    },
  ];
  return (
    <section id="planos" className="px-5 py-32 md:px-10 md:py-40" style={{ background: PAPER, color: INK, ...sans }}>
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <h2 className="max-w-2xl text-[clamp(2.2rem,5vw,4.6rem)] leading-none tracking-[-0.02em]" style={serif}>
            Grátis pra começar. +Premium quando precisar de mais.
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

/* ------------------------------------------------------------------ */
/*  Final                                                              */
/* ------------------------------------------------------------------ */
export const Finale = () => (
  <section className="px-5 pb-10 pt-32 md:px-10 md:pt-44" style={{ background: INK, color: PAPER, ...sans }}>
    <div className="mx-auto max-w-7xl">
      <Reveal>
        <h2 className="text-[clamp(3rem,10vw,10rem)] leading-[0.9] tracking-[-0.035em]" style={serif}>
          Escreva o
          <br />
          <span style={{ color: MINT, fontStyle: "italic" }}>próximo mês.</span>
        </h2>
      </Reveal>
      <Reveal delay={0.1} className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/comecar"
          className="mag inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-base font-semibold"
          style={{ background: MINT, color: INK }}
        >
          Começar grátis <ArrowUpRight className="h-5 w-5" />
        </Link>
        <Link
          to="/download"
          className="inline-flex items-center justify-center gap-2 rounded-full border px-8 py-4 text-base font-medium"
          style={{ borderColor: "rgba(244,241,234,.3)" }}
        >
          <Download className="h-5 w-5" /> Baixar para Android
        </Link>
      </Reveal>
      <footer
        className="mt-32 flex flex-col gap-4 border-t pt-8 text-sm md:flex-row md:items-center md:justify-between"
        style={{ borderColor: "rgba(244,241,234,.14)", color: "rgba(244,241,234,.55)" }}
      >
        <span>© {new Date().getFullYear()} +Ctrl</span>
        <nav className="flex gap-6">
          <Link to="/pricing">Planos</Link>
          <Link to="/support">Suporte</Link>
          <Link to="/terms">Termos</Link>
          <Link to="/privacy">Privacidade</Link>
          <Link to="/cookies">Cookies</Link>
        </nav>
      </footer>
    </div>
  </section>
);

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
