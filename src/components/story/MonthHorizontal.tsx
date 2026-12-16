import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, INK, MINT, PAPER, SUBS, brl, sans, serif } from "./chapters";
import { BrandBadge } from "./brands";

gsap.registerPlugin(ScrollTrigger);

/** Desktop: o mês corre na horizontal enquanto você rola; o total sobe embaralhando. */
export const MonthHorizontal = () => {
  const root = useRef<HTMLElement>(null);
  const totalRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const track = el.querySelector<HTMLElement>(".mh-track")!;
      const cards = gsap.utils.toArray<HTMLElement>(".mh-card");
      const dist = () => track.scrollWidth - window.innerWidth + 80;
      const counter = { v: 0 };
      const sums = SUBS.map((_, i) => SUBS.slice(0, i + 1).reduce((s, x) => s + x.value, 0));
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: () => `+=${dist() * 1.2}`, scrub: 0.6, pin: ".mh-pin", invalidateOnRefresh: true },
      });
      tl.to(track, { x: () => -dist(), ease: "none", duration: SUBS.length }, 0);
      cards.forEach((c, i) => {
        tl.to(`.mh-day[data-day="${Number(SUBS[i].day)}"]`, { backgroundColor: CORAL, color: INK, duration: 0.3 }, i * 0.8);
        tl.fromTo(c, { rotate: 6, y: 80, opacity: 0.2 }, { rotate: 0, y: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, i * 0.8)
          .to(counter, {
            v: sums[i], duration: 0.6, ease: "power1.out",
            onUpdate: () => {
              if (totalRef.current) totalRef.current.textContent = brl(counter.v);
            },
          }, i * 0.8);
      });
      tl.to(".mh-day:not(.mh-hit)", { backgroundColor: "rgba(31,209,138,.12)", duration: 0.3 }, ">").to(".mh-total", { color: CORAL, duration: 0.3 }, ">-0.3").to(".mh-end", { autoAlpha: 1, duration: 0.3 }, "<");
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} style={{ background: INK, color: PAPER, ...sans }}>
      <div className="mh-pin relative flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto mb-12 flex w-full max-w-7xl items-end justify-between gap-10 px-10">
          <div>
            <div className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
              <span style={{ color: CORAL }}>01</span>
              <span className="h-px w-10 bg-current opacity-40" />
              <span>O mês</span>
            </div>
            <h2 className="text-[clamp(2.4rem,5vw,5rem)] leading-[1] tracking-[-0.02em]" style={serif}>
              Nada aqui é caro. <span style={{ color: CORAL, fontStyle: "italic" }}>É o conjunto.</span>
            </h2>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.5)" }}>Saiu da sua conta</p>
            <p className="mh-total mt-2 text-[clamp(3rem,6vw,6rem)] leading-none tabular-nums tracking-[-0.03em]" style={serif}>
              <span ref={totalRef}>{brl(0)}</span>
            </p>
            <p className="mh-end invisible mt-2 text-sm" style={{ color: "rgba(244,241,234,.7)" }}>
              {SUBS.length} cobranças. Você lembrava de metade.
            </p>
          </div>
        </div>
        <div className="mx-auto mb-8 flex w-full max-w-7xl gap-1.5 px-10">
          {Array.from({ length: 31 }, (_, d) => {
            const hit = SUBS.some((x) => Number(x.day) === d + 1);
            return (
              <span key={d} className={`mh-day flex h-9 flex-1 items-center justify-center rounded-md text-[11px] tabular-nums ${hit ? "mh-hit" : ""}`}
                data-day={d + 1} style={{ background: "rgba(244,241,234,.05)", color: "rgba(244,241,234,.4)" }}>{d + 1}</span>
            );
          })}
        </div>
        <div className="mh-track flex w-max gap-5 pl-10 pr-[30vw]">
          {SUBS.map((s, i) => (
            <article key={s.name} className="mh-card flex h-[300px] w-[260px] shrink-0 flex-col justify-between rounded-[1.75rem] border p-7"
              style={{ borderColor: "rgba(244,241,234,.14)", background: i % 3 === 1 ? "rgba(255,91,58,.08)" : "rgba(244,241,234,.04)" }}>
              <div className="flex items-start justify-between">
                <span className="text-[4.5rem] leading-none tabular-nums" style={{ ...serif, color: "rgba(244,241,234,.9)" }}>{s.day}</span>
                <BrandBadge name={s.name} size={44} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em]" style={{ color: CORAL }}>cobrado dia {s.day}</p>
                <p className="mt-1 text-lg">{s.name}</p>
                <p className="mt-1 text-2xl tabular-nums" style={serif}>{brl(s.value)}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mx-auto mt-8 w-full max-w-7xl px-10 text-xs" style={{ color: "rgba(244,241,234,.4)" }}>Valores ilustrativos.</p>
      </div>
    </section>
  );
};
