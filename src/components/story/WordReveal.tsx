import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, DEEP, SURFACE, MINT, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

const LINE = "Mesmo salário. Mesma vida. Só que agora você sabe pra onde ele vai.";

/** Texto que acende palavra por palavra conforme o scroll. */
export const WordReveal = () => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".wr-w", { opacity: 0.12 }, {
        opacity: 1, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 60%", scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);
  const words = LINE.split(" ");
  return (
    <section ref={root} className="px-5 py-40 md:px-10 md:py-56" style={{ background: SURFACE, color: PAPER, ...sans }}>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
          <span style={{ color: CORAL }}>05</span><span className="h-px w-10 bg-current opacity-40" /><span>O mês seguinte</span>
        </div>
        <p className="text-[clamp(2.4rem,7vw,6.8rem)] leading-[1] tracking-[-0.025em]" style={serif}>
          {words.map((w, i) => (
            <span key={i} className="wr-w inline-block pr-[0.25em]" style={i > 3 ? { color: MINT, fontStyle: "italic" } : undefined}>{w}</span>
          ))}
        </p>
      </div>
    </section>
  );
};
