import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PAPER } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

/**
 * Passagem do escuro pro claro: a parte clara sobe como uma folha por cima da escura,
 * com cantos arredondados que se abrem até ocupar a tela toda. Usa clip-path (não transform)
 * pra não quebrar as seções fixadas que vêm dentro dela.
 */
export const LightSheet = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el,
        { clipPath: "inset(0% 5% 0% 5% round 56px 56px 0 0)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px 0px 0 0)", ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 15%", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className="relative z-10 -mt-24 pt-6" style={{ background: PAPER }}>
      {children}
    </div>
  );
};
