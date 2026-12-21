import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, INK, PAPER, sans, serif } from "./chapters";
import { BrandBadge } from "./brands";

gsap.registerPlugin(ScrollTrigger);

const NOTES = [
  { app: "Nubank", title: "Compra aprovada", body: "Curso Online · R$ 1.078,80 (renovação anual)", time: "agora" },
  { app: "WhatsApp", title: "Lucas", body: "e o dinheiro do show, vai me pagar quando? 😅", time: "agora" },
  { app: "Nubank", title: "Sua fatura fechou", body: "Valor total: R$ 2.184,37. Vence dia 22.", time: "2 min" },
  { app: "Netflix", title: "Pagamento recusado", body: "Atualize seu cartão para continuar assistindo.", time: "1 h" },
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
        if (i > 0) tl.to(items.slice(0, i), { y: (k) => (i - k) * 92, opacity: (k) => 1 - (i - k) * 0.14, duration: 1, ease: "power2.inOut" }, i);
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
            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link to="/download" className="inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3 text-[15px] font-medium" style={{ borderColor: "rgba(244,241,234,.25)" }}>
                <Download className="h-4 w-4" /> Baixar para Android
              </Link>
              <span className="text-sm" style={{ color: "rgba(244,241,234,.55)" }}>O +Ctrl também funciona no celular.</span>
            </div>
          </div>
          <div className="relative mx-auto h-[560px] w-[300px] overflow-hidden rounded-[2.75rem] border sm:w-[320px]"
            style={{ borderColor: "rgba(244,241,234,.14)", background: "linear-gradient(160deg,#1d3a30 0%,#0f1d18 45%,#2a1612 100%)", boxShadow: "0 50px 100px -40px rgba(0,0,0,.8)" }}>
            <div aria-hidden className="absolute -left-16 top-40 h-64 w-64 rounded-full blur-3xl" style={{ background: "rgba(31,209,138,.22)" }} />
            <div aria-hidden className="absolute -right-16 bottom-0 h-64 w-64 rounded-full blur-3xl" style={{ background: "rgba(255,91,58,.18)" }} />
            <div className="relative flex justify-between px-7 pt-4 text-[12px] font-medium"><span>09:41</span><span>5G ▮▮▮</span></div>
            <p className="relative mt-6 text-center text-[13px]" style={{ color: "rgba(244,241,234,.7)" }}>segunda-feira, 22 de dezembro</p>
            <p className="relative text-center text-[64px] font-light leading-none tracking-tight">09:41</p>
            <div className="relative mx-3 mt-6">
              {NOTES.map((n, i) => (
                <div key={i} className="sn-item absolute inset-x-0 top-0 flex gap-3 rounded-[1.4rem] p-3.5"
                  style={{ zIndex: 10 + i, background: "rgba(30,34,32,.72)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(244,241,234,.08)" }}>
                  <BrandBadge name={n.app} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold">{n.app === "WhatsApp" ? "WhatsApp" : n.app}</span>
                      <span style={{ color: "rgba(244,241,234,.45)" }}>{n.time}</span>
                    </div>
                    <p className="text-[13px] font-medium">{n.title}</p>
                    <p className="text-[12.5px] leading-snug" style={{ color: "rgba(244,241,234,.72)" }}>{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="absolute bottom-2 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full" style={{ background: "rgba(244,241,234,.5)" }} />
          </div>
        </div>
      </div>
    </section>
  );
};
