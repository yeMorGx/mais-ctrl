import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DEEP, INK, PAPER, sans, serif } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

export const SCREENS = [
  { img: "/landing/d-overview.webp", mob: "/landing/m-0.webp", k: "Dashboard", t: "The whole month on one screen.", d: "Monthly total, subscriptions, installments and card statements side by side. Filter by type and period." },
  { img: "/landing/d-chart.webp", mob: "/landing/m-2.webp", k: "Trends", t: "See when spending went up.", d: "Month-over-month chart and a heat map, so a spike shows up before it becomes a habit." },
  { img: "/landing/d-sources.webp", mob: "/landing/m-3.webp", k: "Where it goes", t: "Every dollar has a name.", d: "Breakdown by source and a ranking of your biggest expenses, card by card." },
  { img: "/landing/d-bills.webp", mob: "/landing/m-1.webp", k: "Bills this month", t: "What is due, when and how much.", d: "Fixed and one-off bills in one list, with a countdown to each due date." },
];

/** Desktop: lista de recursos à esquerda e o print grande à direita, trocando com uma cortina. */
export const ScreensShowcase = () => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const shots = gsap.utils.toArray<HTMLElement>(".ss-shot");
      const tabs = gsap.utils.toArray<HTMLElement>(".ss-tab");
      const bars = gsap.utils.toArray<HTMLElement>(".ss-bar");
      gsap.set(shots.slice(1), { clipPath: "inset(0 0 100% 0)" });
      gsap.set(tabs.slice(1), { opacity: 0.35 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: `+=${SCREENS.length * 80}%`, scrub: 0.6, pin: ".ss-pin" } });
      SCREENS.forEach((_, i) => {
        tl.fromTo(bars[i], { scaleY: 0 }, { scaleY: 1, duration: 1, ease: "none" }, i);
        if (i === 0) return;
        tl.to(shots[i], { clipPath: "inset(0 0 0% 0)", duration: 0.5, ease: "power2.inOut" }, i - 0.25)
          .fromTo(shots[i].querySelector("img"), { scale: 1.08 }, { scale: 1, duration: 0.6, ease: "power2.out" }, i - 0.25)
          .to(tabs[i - 1], { opacity: 0.35, duration: 0.2 }, i - 0.25)
          .to(tabs[i], { opacity: 1, duration: 0.2 }, i - 0.25);
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} style={{ background: PAPER, color: INK, ...sans }}>
      <div className="ss-pin flex h-screen items-center px-10">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[0.8fr_1.6fr] items-center gap-14">
          <div>
            <div className="mb-8 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(11,16,14,.5)" }}>
              <span style={{ color: DEEP }}>03</span><span className="h-px w-10 bg-current opacity-40" /><span>The real app</span>
            </div>
            <div className="space-y-7">
              {SCREENS.map((s) => (
                <div key={s.k} className="ss-tab relative pl-6">
                  <span className="absolute left-0 top-0 h-full w-[2px] rounded-full" style={{ background: "rgba(11,16,14,.12)" }} />
                  <span className="ss-bar absolute left-0 top-0 h-full w-[2px] origin-top rounded-full" style={{ background: DEEP }} />
                  <p className="text-sm font-medium" style={{ color: DEEP }}>{s.k}</p>
                  <h3 className="mt-1 text-3xl leading-tight tracking-[-0.01em]" style={serif}>{s.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "rgba(11,16,14,.6)" }}>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[1.4rem] border" style={{ borderColor: "rgba(11,16,14,.12)", boxShadow: "0 60px 120px -50px rgba(12,59,44,.55)" }}>
            <div className="flex items-center gap-2 px-4 py-3" style={{ background: "#171a19" }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />)}
            </div>
            <div className="relative aspect-16/10" style={{ background: "#0f1110" }}>
              {SCREENS.map((s, i) => (
                <div key={s.img} className="ss-shot absolute inset-0 grid place-items-center overflow-hidden p-6" style={{ zIndex: i, background: "#0f1110" }}>
                  <img src={s.img} alt={`App screen: ${s.k}`} className="max-h-full w-full rounded-lg object-contain" draggable={false} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/** Celular: carrossel de prints, sem moldura de aparelho. */
export const ScreensCarousel = () => (
  <section className="py-20" style={{ background: PAPER, color: INK, ...sans }}>
    <div className="px-5">
      <p className="mb-4 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(11,16,14,.5)" }}><span style={{ color: DEEP }}>03</span> · The real app</p>
      <h2 className="text-[2.5rem] leading-none tracking-[-0.02em]" style={serif}>
        Swipe <span style={{ color: DEEP, fontStyle: "italic" }}>to see the screens.</span>
      </h2>
    </div>
    <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 scrollbar-none">
      {SCREENS.map((s) => (
        <figure key={s.mob} className="w-[74vw] max-w-[300px] shrink-0 snap-center">
          <div className="overflow-hidden rounded-[1.75rem] border" style={{ borderColor: "rgba(11,16,14,.12)" }}>
            <img src={s.mob} alt={`App screen: ${s.k}`} className="block aspect-9/17 w-full object-cover object-top" loading="lazy" draggable={false} />
          </div>
          <figcaption className="mt-4">
            <p className="text-sm font-medium" style={{ color: DEEP }}>{s.k}</p>
            <p className="mt-1 text-2xl leading-tight" style={serif}>{s.t}</p>
            <p className="mt-1 text-sm" style={{ color: "rgba(11,16,14,.6)" }}>{s.d}</p>
          </figcaption>
        </figure>
      ))}
    </div>
    <p className="px-5 text-xs" style={{ color: "rgba(11,16,14,.45)" }}>Real screenshots of the app with sample data.</p>
  </section>
);
