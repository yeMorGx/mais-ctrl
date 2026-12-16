import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, INK, PAPER, sans, serif } from "./chapters";
import { BrandBadge } from "./brands";

gsap.registerPlugin(ScrollTrigger);

const NOTES = [
  { app: "Nubank", title: "Compra aprovada", body: "Curso Online · R$ 1.078,80 (renovação anual)", time: "agora" },
  { app: "Nubank", title: "Sua fatura fechou", body: "Valor total: R$ 2.184,37. Vence dia 22.", time: "2 min" },
  { app: "Netflix", title: "Pagamento recusado", body: "Atualize seu cartão para continuar assistindo.", time: "1 h" },
  { app: "Banco", title: "Saldo baixo", body: "Sua conta está com R$ 37,12.", time: "ontem" },
];

/** O susto: notificações empilhando na tela de bloqueio enquanto você rola. */
export const ScareNotifications = ({ pin = true }: { pin?: boolean }) => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".sn-item");
      const tl = gsap.timeline({
        scrollTrigger: pin
          ? { trigger: el, start: "top top", end: "+=160%", scrub: 0.6, pin: ".sn-pin" }
          : { trigger: el, start: "top 70%", end: "bottom 70%", scrub: 0.6 },
      });
      items.forEach((it, i) => {
        tl.fromTo(it, { y: -60, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 1, ease: "back.out(1.4)" }, i);
        if (i > 0) tl.to(items.slice(0, i), { y: (k) => (i - k) * 98, opacity: (k) => 1 - (i - k) * 0.14, duration: 1, ease: "power2.inOut" }, i);
      });
    }, el);
    return () => ctx.revert();
  }, [pin]);

  return (
    <section ref={root} style={{ background: INK, color: PAPER, ...sans }}>
      <div className={`sn-pin flex ${pin ? "h-screen" : "py-24"} items-center px-5 md:px-10`}>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 md:grid-cols-2">
          <div>
            <div className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
              <span style={{ color: CORAL }}>02</span><span className="h-px w-10 bg-current opacity-40" /><span>O susto</span>
            </div>
            <h2 className="text-[clamp(2.2rem,4.6vw,4.4rem)] leading-[1.02] tracking-[-0.02em]" style={serif}>
              O plano anual que renovou sozinho. A fatura que fechou ontem.{" "}
              <span style={{ color: "rgba(244,241,234,.45)" }}>Você descobre pela notificação.</span>
            </h2>
          </div>
          <div className="relative mx-auto h-[520px] w-full max-w-[380px]">
            <div className="absolute inset-0 rounded-[2.5rem] opacity-60" style={{ background: "radial-gradient(circle at 50% 30%, rgba(255,91,58,.18), transparent 70%)" }} />
            <p className="relative text-center text-6xl font-light tracking-tight" style={{ color: "rgba(244,241,234,.9)" }}>09:41</p>
            <p className="relative mb-6 text-center text-sm" style={{ color: "rgba(244,241,234,.5)" }}>segunda-feira, 22 de dezembro</p>
            <div className="relative">
              {NOTES.map((n, i) => (
                <div key={i} className="sn-item absolute inset-x-0 top-0 flex gap-3 rounded-3xl p-4"
                  style={{ zIndex: 10 + i, background: "rgba(40,44,42,.82)", backdropFilter: "blur(20px)", border: "1px solid rgba(244,241,234,.08)", transformOrigin: "50% 0%" }}>
                  <BrandBadge name={n.app} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold">{n.app}</span>
                      <span style={{ color: "rgba(244,241,234,.45)" }}>{n.time}</span>
                    </div>
                    <p className="text-[14px] font-medium">{n.title}</p>
                    <p className="text-[13px] leading-snug" style={{ color: "rgba(244,241,234,.7)" }}>{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
