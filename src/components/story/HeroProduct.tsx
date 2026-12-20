import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Download } from "lucide-react";
import { CORAL, DEEP, INK, MINT, PAPER, afterPreloader, sans, serif } from "./chapters";
import { BrandBadge } from "./brands";
import Silk from "@/components/reactbits/Silk";
import ShinyText from "@/components/reactbits/ShinyText";

gsap.registerPlugin(ScrollTrigger);

const Chip = ({ cls, children, style }: { cls: string; children: React.ReactNode; style?: React.CSSProperties }) => (
  <div className={`${cls} absolute z-20 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-[0_24px_50px_-20px_rgba(0,0,0,.7)]`}
    style={{ background: "rgba(20,24,22,.86)", borderColor: "rgba(244,241,234,.12)", backdropFilter: "blur(14px)", color: PAPER, ...style }}>
    {children}
  </div>
);

/** Herói centrado no produto: print real do painel inclinado em 3D que se endireita ao rolar. */
export const HeroProduct = ({ mobile = false }: { mobile?: boolean }) => {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      // a entrada espera a tela de carregamento subir
      const intro = gsap.timeline({ paused: true })
        .from(".hp-in", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08 }, 0.1)
        .from(".hp-shot", { y: 120, opacity: 0, rotateX: 30, duration: 1.4, ease: "power3.out" }, 0.35)
        .from(".hp-chip", { scale: 0.8, opacity: 0, duration: 0.8, ease: "back.out(1.6)", stagger: 0.15 }, 1.1);
      afterPreloader(() => intro.play());
      if (!mobile) {
        gsap.fromTo(".hp-shot", { rotateX: 24, scale: 0.92 }, {
          rotateX: 0, scale: 1, ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom 40%", scrub: true },
        });
        gsap.to(".hp-chip-a", { y: -120, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        gsap.to(".hp-chip-b", { y: -60, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        gsap.to(".hp-chip-c", { y: -180, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
      }
    }, el);
    return () => ctx.revert();
  }, [mobile]);

  return (
    <section ref={root} className="relative overflow-hidden px-5 pb-20 pt-32 md:px-10 md:pb-32 md:pt-40" style={{ background: INK, color: PAPER, ...sans }}>
      {/* fundo: aurora + grade */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 opacity-80">
          <Silk color="#0C3B2C" sheenColor={MINT} speed={0.6} scale={1.1} rotation={-0.35} />
        </div>
        <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 60% 45% at 50% 32%, ${INK}e6, ${INK}66 60%, transparent), linear-gradient(180deg, transparent 55%, ${INK} 92%)` }} />
      </div>

      <div className="relative mx-auto max-w-5xl text-center">
        <p className="hp-in mx-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: "rgba(244,241,234,.16)", color: "rgba(244,241,234,.75)" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: MINT }} />
          <ShinyText text="Web and Android · free for up to 5 subscriptions" color="rgba(244,241,234,.7)" shineColor="#ffffff" speed={3} />
        </p>
        <h1 className="hp-in mt-6 text-[clamp(2.8rem,7vw,6.6rem)] leading-[0.95] tracking-[-0.03em]" style={serif}>
          Subscriptions, cards and installments
          <span className="block" style={{ color: MINT, fontStyle: "italic" }}>in one dashboard.</span>
        </h1>
        <p className="hp-in mx-auto mt-6 max-w-xl text-base leading-relaxed md:text-lg" style={{ color: "rgba(244,241,234,.7)" }}>
          Add what you pay every month. +Ctrl adds it all up, alerts you before each charge and shows where you can cut back.
        </p>
        <div className="hp-in mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/comecar" className="mag inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/download" className="inline-flex items-center justify-center gap-2 rounded-full border px-7 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
            <Download className="h-4 w-4" /> Download for Android
          </Link>
        </div>
      </div>

      <div className="relative mx-auto mt-16 max-w-6xl md:mt-20" style={{ perspective: 1800 }}>
        <div className="hp-shot relative origin-top overflow-hidden rounded-2xl border md:rounded-[1.4rem]" style={{ borderColor: "rgba(244,241,234,.14)", boxShadow: `0 80px 140px -50px ${MINT}55, 0 40px 80px -40px rgba(0,0,0,.9)` }}>
          {mobile ? (
            <img src="/landing/m-1.webp" alt="+Ctrl dashboard on a phone" width={600} height={1298} className="block h-auto w-full" />
          ) : (
            <>
              <div className="flex items-center gap-2 px-4 py-3" style={{ background: "#171a19" }}>
                {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />)}
                <span className="mx-auto rounded-md px-20 py-1 text-xs" style={{ background: "#0e100f", color: "rgba(244,241,234,.45)" }}>maisctrl.com/dashboard</span>
              </div>
              <img src="/landing/d-overview.webp" alt="+Ctrl dashboard" width={1600} height={900} className="block h-auto w-full" />
            </>
          )}
        </div>

        <Chip cls="hp-chip hp-chip-a -left-4 top-[18%] md:-left-14" >
          <BrandBadge name="Netflix" size={36} />
          <div className="text-left">
            <p className="text-[13px] font-medium">Netflix renews tomorrow</p>
            <p className="text-xs" style={{ color: "rgba(244,241,234,.55)" }}>$17.99 · Chase card</p>
          </div>
        </Chip>
        <Chip cls="hp-chip hp-chip-b -right-3 top-[44%] md:-right-12">
          <BrandBadge name="Spotify" size={36} />
          <div className="text-left">
            <p className="text-[13px] font-medium">Spotify Family split 4 ways</p>
            <p className="text-xs" style={{ color: MINT }}>You pay $5.00</p>
          </div>
        </Chip>
        <Chip cls="hp-chip hp-chip-c bottom-[10%] left-[8%] hidden md:flex">
          <span className="grid h-9 w-9 place-items-center rounded-xl text-lg" style={{ background: `${CORAL}22`, color: CORAL }}>!</span>
          <div className="text-left">
            <p className="text-[13px] font-medium">Card statement due in 5 days</p>
            <p className="text-xs" style={{ color: "rgba(244,241,234,.55)" }}>$2,184.37</p>
          </div>
        </Chip>
      </div>
      <p className="relative mx-auto mt-6 mb-12 max-w-6xl text-center text-xs" style={{ color: "rgba(244,241,234,.35)" }}>Real screenshot of the app with sample data.</p>
    </section>
  );
};
