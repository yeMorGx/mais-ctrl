import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DEEP, SURFACE, INK, MINT, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

/* Ícones próprios, traço grosso, pra fugir do visual genérico */
const I = {
  bell: (
    <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 42V29a14 14 0 0 1 28 0v13l5 6H13z" /><path d="M27 54a5 5 0 0 0 10 0" /><circle cx="47" cy="17" r="6" fill={MINT} stroke="none" />
    </svg>
  ),
  share: (
    <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="8" y="14" width="30" height="36" rx="7" /><rect x="26" y="14" width="30" height="36" rx="7" fill={MINT} fillOpacity=".25" /><path d="M23 32h18" />
    </svg>
  ),
  couple: (
    <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="23" cy="22" r="8" /><circle cx="41" cy="22" r="8" fill={MINT} fillOpacity=".3" /><path d="M9 52c2-9 8-14 14-14s12 5 14 14M27 52c2-9 8-14 14-14s12 5 14 14" />
    </svg>
  ),
  ai: (
    <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 14h44v28H30l-12 10V42h-8z" /><path d="M24 28l4-6 4 6 4-6 4 6" stroke={MINT} />
    </svg>
  ),
};

export const FEATURE_CARDS = [
  { icon: I.bell, title: "Aviso antes de cobrar", text: "O alerta chega antes do vencimento. Dá tempo de cancelar, negociar ou se preparar.", bg: PAPER, fg: INK },
  { icon: I.share, title: "+Share", text: "Divide a assinatura com quem usa junto e mostra quanto cada um deve. Acabou o 'te passo o Pix depois'.", bg: "#E6EFE4", fg: INK },
  { icon: I.couple, title: "+Couple", text: "As contas da casa pra dois, sem planilha e sem climão na hora de acertar.", bg: SURFACE, fg: PAPER },
  { icon: I.ai, title: "Ctrl AI", text: "Pergunte em português, tipo 'onde dá pra cortar R$ 100?', e receba a resposta com os seus números.", bg: INK, fg: PAPER },
];

export const StackCards = () => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".sc-card");
      cards.forEach((c, i) => {
        if (i === cards.length - 1) return;
        gsap.to(c, {
          scale: 0.94 + i * 0.015, ease: "none",
          scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 18%", scrub: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="recursos" className="px-10 pb-40" style={{ background: PAPER, color: INK, ...sans }}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-14 flex items-center gap-3 pt-32 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(10,10,10,.5)" }}>
          <span style={{ color: DEEP }}>04</span><span className="h-px w-10 bg-current opacity-40" /><span>No dia a dia</span>
        </div>
        {FEATURE_CARDS.map((f, i) => (
          <div key={f.title} className="sc-card sticky mb-10 flex min-h-[420px] origin-top flex-col justify-between rounded-[2.5rem] border p-12 shadow-[0_40px_80px_-40px_rgba(10,10,10,.35)]"
            style={{ top: `${110 + i * 22}px`, background: f.bg, color: f.fg, borderColor: "rgba(10,10,10,.1)" }}>
            <div className="flex items-start justify-between">
              <span style={{ color: f.fg }}>{f.icon}</span>
              <span className="text-sm tabular-nums opacity-50">0{i + 1} / 0{FEATURE_CARDS.length}</span>
            </div>
            <div>
              <h3 className="text-[clamp(3rem,6vw,5.5rem)] leading-none tracking-[-0.03em]" style={serif}>{f.title}</h3>
              <p className="mt-5 max-w-xl text-xl leading-relaxed opacity-70">{f.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
