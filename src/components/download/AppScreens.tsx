import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { LogoMark } from "@/components/Logo";
import { BrandBadge } from "@/components/story/brands";
import { CORAL, INK, MINT, PAPER, brl, serif } from "@/components/story/chapters";

const dim = "rgba(244,241,234,.55)";
const card = { background: "rgba(244,241,234,.05)", border: "1px solid rgba(244,241,234,.08)" };

/** Pedaço do app desenhado no visual da landing: um painel de vidro, sem formato de aparelho. */
export const Screen = ({ children, glow = MINT, className = "" }: { children: ReactNode; glow?: string; className?: string }) => (
  <div className={`relative mx-auto w-full max-w-[400px] lg:max-w-[440px] ${className}`}>
    <div aria-hidden className="absolute -inset-10 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${glow}40, transparent 65%)` }} />
    <div className="relative overflow-hidden rounded-[2rem] pb-5"
      style={{ background: "#111111", border: "1px solid rgba(244,241,234,.12)", boxShadow: "0 60px 120px -50px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.06)" }}>
      {children}
    </div>
  </div>
);

const Top = ({ title }: { title: string }) => (
  <div className="flex items-center justify-between px-5 pt-4">
    <div className="flex items-center gap-2"><LogoMark className="h-5 w-5" /><span className="text-[13px] font-semibold" style={{ color: PAPER }}>{title}</span></div>
    <span className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-semibold" style={{ background: MINT, color: INK }}>GM</span>
  </div>
);

const SUBS = [
  { n: "Netflix", v: 55.9, d: 3 },
  { n: "Spotify", v: 21.9, d: 5 },
  { n: "ChatGPT Plus", v: 119.9, d: 8 },
  { n: "Amazon Prime", v: 19.9, d: 14 },
  { n: "Globoplay", v: 22.9, d: 20 },
];
const TOTAL = SUBS.reduce((t, s) => t + s.v, 0);

/** 01: o mês inteiro numa tela. */
export const MonthScreen = () => (
  <>
    <Top title="Meu mês" />
    <div className="px-5 pt-6">
      <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: dim }}>Sai em dezembro</p>
      <p className="mt-1 text-[46px] leading-none tracking-tight" style={{ ...serif, color: PAPER }}>{brl(TOTAL)}</p>
      <div className="mt-4 flex h-2 overflow-hidden rounded-full">
        {SUBS.map((s, k) => <span key={s.n} style={{ width: `${(s.v / TOTAL) * 100}%`, background: [MINT, "#F4F1EA99", CORAL, "#F4F1EA66", "#F4F1EA33"][k] }} />)}
      </div>
      <p className="mt-2 text-[11px]" style={{ color: dim }}>5 assinaturas · {brl(TOTAL * 12)} por ano</p>
    </div>
    <div className="mt-5 space-y-2 px-4">
      {SUBS.map((s) => (
        <div key={s.n} className="flex items-center gap-3 rounded-2xl p-2.5" style={card}>
          <BrandBadge name={s.n} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium" style={{ color: PAPER }}>{s.n}</p>
            <p className="text-[11px]" style={{ color: dim }}>todo dia {s.d}</p>
          </div>
          <p className="text-[13px] tabular-nums" style={{ color: PAPER }}>{brl(s.v)}</p>
        </div>
      ))}
    </div>
  </>
);

const NOTES = [
  { app: "WhatsApp", t: "MaisCtrl: ChatGPT Plus renova em 3 dias", b: "R$ 119,90 no cartão Nubank, dia 8.", when: "agora", hot: true },
  { app: "E-mail", t: "MaisCtrl: Spotify renova hoje", b: "R$ 21,90 no cartão Inter.", when: "07:00" },
];

/** 02: tela de bloqueio com os avisos do MaisCtrl. */
export const NoticeScreen = ({ play = true }: { play?: boolean }) => (
  <div className="relative -mb-5 pb-5" style={{ background: "linear-gradient(170deg,#1A1A1A 0%,#111111 60%,#141414 100%)" }}>
    <div className="flex items-baseline justify-between px-5 pt-6">
      <p className="text-[34px] font-light leading-none tracking-tight" style={{ color: PAPER }}>09:41</p>
      <p className="text-[12px]" style={{ color: "rgba(244,241,234,.7)" }}>sábado, 5 de dezembro</p>
    </div>
    <div className="mt-5 space-y-2.5 px-3">
      {NOTES.map((n, k) => (
        <motion.div key={n.t} className="flex gap-3 rounded-[1.3rem] p-3"
          initial={play ? { opacity: 0, y: -24, scale: 0.95 } : false}
          whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ delay: 0.3 + k * 0.45, type: "spring", damping: 18, stiffness: 200 }}
          style={{ background: n.hot ? "rgba(31,209,138,.14)" : "rgba(30,34,32,.75)", backdropFilter: "blur(18px)", border: `1px solid ${n.hot ? "rgba(31,209,138,.35)" : "rgba(244,241,234,.08)"}` }}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: MINT }}><LogoMark className="h-5 w-5 invert" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex justify-between text-[11px]" style={{ color: dim }}><span>{n.app}</span><span>{n.when}</span></div>
            <p className="text-[13px] font-semibold leading-snug" style={{ color: PAPER }}>{n.t}</p>
            <p className="text-[12px] leading-snug" style={{ color: "rgba(244,241,234,.7)" }}>{n.b}</p>
          </div>
        </motion.div>
      ))}
    </div>
    <div className="mx-3 mt-3 flex items-center justify-between rounded-2xl px-4 py-3 text-[12px]" style={card}>
      <span style={{ color: dim }}>Avisar antes de cobrar</span>
      <span className="flex gap-1.5">{[1, 3, 7].map((d) => <span key={d} className="rounded-full px-2.5 py-1" style={d === 3 ? { background: MINT, color: INK } : { background: "rgba(244,241,234,.08)", color: PAPER }}>{d} {d === 1 ? "dia" : "dias"}</span>)}</span>
    </div>
  </div>
);

const PEOPLE = [
  { n: "Você", ok: true }, { n: "Ana", ok: true }, { n: "Lucas", ok: false }, { n: "Bia", ok: true },
];

/** 03: assinatura dividida no +Share. */
export const ShareScreen = () => (
  <>
    <Top title="+Share" />
    <div className="px-4 pt-5">
      <div className="rounded-3xl p-4" style={card}>
        <div className="flex items-center gap-3">
          <BrandBadge name="Spotify" size={42} />
          <div><p className="text-[15px] font-semibold" style={{ color: PAPER }}>Spotify Família</p><p className="text-[11px]" style={{ color: dim }}>R$ 34,90 · dividido em 4</p></div>
        </div>
        <p className="mt-5 text-[11px] uppercase tracking-[0.2em]" style={{ color: dim }}>Cada um paga</p>
        <p className="text-[40px] leading-none" style={{ ...serif, color: MINT }}>R$ 8,73</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {PEOPLE.map((p) => (
          <div key={p.n} className="flex items-center gap-3 rounded-2xl p-3" style={card}>
            <span className="grid h-8 w-8 place-items-center rounded-full text-[12px] font-semibold" style={{ background: "rgba(244,241,234,.1)", color: PAPER }}>{p.n[0]}</span>
            <p className="flex-1 text-[13px]" style={{ color: PAPER }}>{p.n}</p>
            <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={p.ok ? { background: "rgba(31,209,138,.15)", color: MINT } : { background: "rgba(255,91,58,.15)", color: CORAL }}>
              {p.ok ? "Pagou" : "Falta pagar"}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-center rounded-2xl py-3 text-[13px] font-semibold" style={{ background: "#25D366", color: "#062b16" }}>
        Convidar pelo WhatsApp
      </div>
    </div>
  </>
);

const PARCELAS = [
  { n: "iPhone 15", p: 4, t: 10, v: 459.9 },
  { n: "Geladeira", p: 7, t: 12, v: 289.0 },
  { n: "Curso de inglês", p: 2, t: 6, v: 180.0 },
];

/** 04: parcelas e quando acabam. */
export const InstallmentsScreen = ({ scrubbed = false }: { scrubbed?: boolean }) => (
  <>
    <Top title="Parcelas" />
    <div className="px-5 pt-6">
      <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: dim }}>Ainda falta pagar</p>
      <p className="mt-1 text-[42px] leading-none tracking-tight" style={{ ...serif, color: PAPER }}>
        {brl(PARCELAS.reduce((t, x) => t + (x.t - x.p) * x.v, 0))}
      </p>
    </div>
    <div className="mt-5 space-y-2.5 px-4">
      {PARCELAS.map((x) => (
        <div key={x.n} className="rounded-2xl p-3.5" style={card}>
          <div className="flex justify-between text-[13px]" style={{ color: PAPER }}><span className="font-medium">{x.n}</span><span className="tabular-nums">{brl(x.v)}</span></div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.08)" }}>
            {scrubbed
              ? <div className="ds-bar h-full rounded-full" data-w={(x.p / x.t) * 100} style={{ background: MINT, width: 0 }} />
              : <motion.div className="h-full rounded-full" style={{ background: MINT }} initial={{ width: 0 }} whileInView={{ width: `${(x.p / x.t) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />}
          </div>
          <p className="mt-1.5 text-[11px]" style={{ color: dim }}>{x.p} de {x.t} · acaba em {["jun", "mai", "abr"][PARCELAS.indexOf(x)]}/27</p>
        </div>
      ))}
    </div>
    <div className="mx-4 mt-2.5 rounded-2xl p-3.5" style={{ background: "rgba(31,209,138,.1)", border: "1px solid rgba(31,209,138,.3)" }}>
      <p className="text-[13px]" style={{ color: PAPER }}>Em <b>abril de 2027</b> a fatura fica {brl(180)} mais leve.</p>
    </div>
  </>
);

const HERO_NOTES = [
  { app: "WhatsApp", t: "MaisCtrl: ChatGPT Plus renova em 3 dias", b: "R$ 119,90 no cartão Nubank, dia 8.", when: "agora", brand: "ChatGPT Plus", x: 0 },
  { app: "E-mail", t: "MaisCtrl: Spotify renova hoje", b: "R$ 21,90 no cartão Inter.", when: "07:00", brand: "Spotify", x: 56 },
  { app: "E-mail", t: "MaisCtrl: dezembro tem R$ 240,50 em assinaturas", b: "5 cobranças. A próxima é a Netflix, dia 3.", when: "dia 1", brand: "Netflix", x: 20 },
];

/** Avisos soltos, sem aparelho: chegam um por um no topo da página. */
export const NoticeStack = () => (
  <div className="relative mx-auto w-full max-w-[440px] space-y-4">
    <div aria-hidden className="absolute -inset-16 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${MINT}33, transparent 65%)` }} />
    {HERO_NOTES.map((n, k) => (
      <motion.div key={n.t} className="relative flex items-center gap-4 rounded-[1.6rem] p-4 sm:p-5"
        initial={{ opacity: 0, y: -30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.6 + k * 0.55, type: "spring", damping: 18, stiffness: 180 }}
        style={{ marginLeft: n.x, background: k === 0 ? "rgba(31,209,138,.12)" : "rgba(22,28,26,.8)", backdropFilter: "blur(18px)", border: `1px solid ${k === 0 ? "rgba(31,209,138,.35)" : "rgba(244,241,234,.1)"}`, boxShadow: "0 30px 60px -30px rgba(0,0,0,.8)" }}>
        <BrandBadge name={n.brand} size={46} />
        <div className="min-w-0 flex-1">
          <div className="flex justify-between text-[12px]" style={{ color: dim }}><span>{n.app}</span><span>{n.when}</span></div>
          <p className="text-[15px] font-semibold leading-snug" style={{ color: PAPER }}>{n.t}</p>
          <p className="text-[13px]" style={{ color: "rgba(244,241,234,.7)" }}>{n.b}</p>
        </div>
      </motion.div>
    ))}
  </div>
);
