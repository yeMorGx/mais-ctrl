import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DEEP, INK, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

/** Passagem do escuro pro claro: a cor do fundo muda aos poucos junto com o texto, sem corte seco. */
export const TurnFade = () => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 60%", scrub: true } });
      tl.fromTo(el, { backgroundColor: INK, color: PAPER }, { backgroundColor: PAPER, color: INK, ease: "none" }, 0)
        .fromTo(".tf-line", { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.15, ease: "power2.out" }, 0.1)
        .fromTo(".tf-accent", { color: "#1FD18A" }, { color: DEEP, ease: "none" }, 0.3);
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} id="como-funciona" className="px-5 py-40 md:px-10 md:py-56" style={{ background: INK, color: PAPER, ...sans }}>
      <h2 className="mx-auto max-w-5xl text-center text-[clamp(2.6rem,7vw,7rem)] leading-[0.98] tracking-[-0.03em]" style={serif}>
        <span className="tf-line block">Agora junta tudo</span>
        <span className="tf-line tf-accent block" style={{ fontStyle: "italic" }}>numa tela só.</span>
      </h2>
    </section>
  );
};
