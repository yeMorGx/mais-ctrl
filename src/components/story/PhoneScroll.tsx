import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, DEEP, INK, MINT, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

export const STEPS = [
  { img: "/landing/m-0.webp", k: "Seu espaço", t: "Abre o app e vê o mês inteiro.", d: "Assinaturas, parcelas, faturas e dívidas no mesmo lugar, com o total no topo." },
  { img: "/landing/m-1.webp", k: "Números", t: "Quanto sai, quanto falta, quanto vem.", d: "Total mensal, projeção do ano, parcelas restantes e o que vence nos próximos dias." },
  { img: "/landing/m-2.webp", k: "Tendência", t: "O gráfico que mostra quando apertou.", d: "Evolução mês a mês e mapa de calor dos gastos. Você vê o pico antes que ele vire hábito." },
  { img: "/landing/m-3.webp", k: "Para onde vai", t: "Cada real com nome e sobrenome.", d: "Distribuição por fonte e os maiores gastos. A fatura do cartão deixa de ser um mistério." },
];

export const PhoneFrame = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div
    className={`relative rounded-[3.2rem] p-[11px] ${className}`}
    style={{
      background: "linear-gradient(145deg,#3a3f3d,#121614 40%,#2b302e)",
      boxShadow: "0 0 0 1.5px #4a504d inset, 0 50px 100px -30px rgba(0,0,0,.7), 0 30px 60px -40px rgba(31,209,138,.35)",
    }}
  >
    <div className="relative h-full w-full overflow-hidden rounded-[2.5rem] bg-black">
      {children}
      <div className="absolute left-1/2 top-2.5 z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
    </div>
  </div>
);

export const PhoneScroll = () => {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const shots = gsap.utils.toArray<HTMLElement>(".ps-shot");
      const texts = gsap.utils.toArray<HTMLElement>(".ps-text");
      const dots = gsap.utils.toArray<HTMLElement>(".ps-dot");
      gsap.set(shots.slice(1), { yPercent: 100 });
      gsap.set(texts.slice(1), { autoAlpha: 0, y: 40 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: `+=${STEPS.length * 90}%`, scrub: 0.8, pin: ".ps-pin" },
      });
      tl.fromTo(".ps-phone", { rotateY: -28, rotateX: 8, rotateZ: -4 }, { rotateY: 18, rotateX: -4, rotateZ: 2, duration: STEPS.length, ease: "none" }, 0);
      for (let i = 1; i < STEPS.length; i++) {
        tl.to(shots[i], { yPercent: 0, duration: 0.6, ease: "power2.inOut" }, i - 0.4)
          .to(shots[i - 1], { scale: 0.9, filter: "brightness(.4)", duration: 0.6, ease: "power2.inOut" }, i - 0.4)
          .to(texts[i - 1], { autoAlpha: 0, y: -40, duration: 0.3 }, i - 0.4)
          .to(texts[i], { autoAlpha: 1, y: 0, duration: 0.3 }, i - 0.15)
          .to(dots[i], { backgroundColor: MINT, scaleY: 1.6, duration: 0.2 }, i - 0.15);
      }
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} style={{ background: INK, color: PAPER, ...sans }}>
      <div className="ps-pin relative flex h-screen items-center overflow-hidden px-10">
        <div aria-hidden className="absolute left-[58%] top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${DEEP}, transparent 65%)` }} />
        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_0.3fr] items-center gap-16">
          <div className="relative h-72">
            <div className="mb-8 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
              <span style={{ color: CORAL }}>04</span>
              <span className="h-px w-10 bg-current opacity-40" />
              <span>O app, de verdade</span>
            </div>
            {STEPS.map((s) => (
              <div key={s.k} className="ps-text absolute inset-x-0 top-12">
                <p className="text-sm font-medium" style={{ color: MINT }}>{s.k}</p>
                <h3 className="mt-3 text-[clamp(2.4rem,4vw,4rem)] leading-[1] tracking-[-0.02em]" style={serif}>{s.t}</h3>
                <p className="mt-5 max-w-md text-lg leading-relaxed" style={{ color: "rgba(244,241,234,.66)" }}>{s.d}</p>
              </div>
            ))}
          </div>
          <div style={{ perspective: 1600 }}>
            <PhoneFrame className="ps-phone h-[640px] w-[300px] [transform-style:preserve-3d]">
              {STEPS.map((s, i) => (
                <img key={s.img} src={s.img} alt={`Tela do app: ${s.k}`} className="ps-shot absolute inset-0 h-full w-full object-cover object-top" style={{ zIndex: i }} draggable={false} />
              ))}
            </PhoneFrame>
          </div>
          <div className="flex flex-col gap-3">
            {STEPS.map((s, i) => (
              <span key={s.k} className="ps-dot h-6 w-[3px] origin-center rounded-full" style={{ background: i === 0 ? MINT : "rgba(244,241,234,.2)" }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
