import { isEn } from "@/i18n/lang";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, INK, MINT, PAPER, SUBS, SUBS_TOTAL, brl, sans, serif } from "./chapters";
import { BrandBadge } from "./brands";

gsap.registerPlugin(ScrollTrigger);

const WEEK = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const OFFSET = 2; // dezembro de 2026 começa numa terça
const DAYS = 31;

/** O mês como calendário: cada cobrança aparece no dia dela enquanto o total sobe. */
export const MonthCalendar = ({ compact = false }: { compact?: boolean }) => {
  const root = useRef<HTMLElement>(null);
  const totalRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const counter = { v: 0 };
      const sums = SUBS.map((_, i) => SUBS.slice(0, i + 1).reduce((s, x) => s + x.value, 0));
      gsap.set(".mc-charge", { scale: 0, opacity: 0 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: compact ? "+=180%" : "+=220%", scrub: 0.6, pin: ".mc-pin" },
      });
      SUBS.forEach((s, i) => {
        const cell = `.mc-day-${Number(s.day)}`;
        tl.to(`${cell} .mc-charge`, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)" }, i)
          .to(cell, { backgroundColor: "rgba(255,91,58,.12)", borderColor: "rgba(255,91,58,.45)", duration: 0.4 }, i)
          .to(counter, {
            v: sums[i], duration: 0.6, ease: "power1.out",
            onUpdate: () => { if (totalRef.current) totalRef.current.textContent = brl(counter.v); },
          }, i);
      });
      tl.to(".mc-total", { color: CORAL, duration: 0.4 }, ">-0.2").to(".mc-note", { autoAlpha: 1, y: 0, duration: 0.4 }, "<");
    }, el);
    return () => ctx.revert();
  }, [compact]);

  // tooltip alinhado pra não sair do calendário nas pontas
  const tipSide = (d: number) => {
    const col = (d - 1 + OFFSET) % 7;
    return col <= 1 ? "left-0" : col >= 5 ? "right-0" : "left-1/2 -translate-x-1/2";
  };
  const charge = (d: number) => SUBS.find((s) => Number(s.day) === d);

  return (
    <section ref={root} style={{ background: INK, color: PAPER, ...sans }}>
      <div className={`mc-pin flex h-svh items-center ${compact ? "px-4" : "px-10"}`}>
        <div className={`mx-auto grid w-full max-w-7xl items-center ${compact ? "gap-5" : "grid-cols-[0.8fr_1.4fr] gap-16"}`}>
          <div>
            <div className="mb-5 flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
              <span style={{ color: CORAL }}>01</span><span className="h-px w-10 bg-current opacity-40" /><span>O mês</span>
            </div>
            <h2 className={`${compact ? "text-[2.1rem]" : "text-[clamp(2.4rem,4.4vw,4.4rem)]"} leading-none tracking-[-0.02em]`} style={serif}>
              Cada assinatura cai num dia diferente.
            </h2>
            <p className={`${compact ? "mt-4" : "mt-10"} text-xs uppercase tracking-[0.22em]`} style={{ color: "rgba(244,241,234,.5)" }}>Total de dezembro</p>
            <p className={`mc-total mt-1 ${compact ? "text-5xl" : "text-[clamp(3rem,6vw,6rem)]"} leading-none tabular-nums tracking-[-0.03em]`} style={serif}>
              <span ref={totalRef}>{brl(0)}</span>
            </p>
            <p className="mc-note invisible mt-2 translate-y-2 text-sm" style={{ color: "rgba(244,241,234,.7)" }}>
              {SUBS.length} cobranças, {brl(SUBS_TOTAL * 12)} por ano.
            </p>
          </div>

          <div className={`rounded-[1.75rem] border ${compact ? "p-3" : "p-6"}`} style={{ borderColor: "rgba(244,241,234,.1)", background: "rgba(244,241,234,.03)" }}>
            <div className="mb-3 flex items-center justify-between px-1">
              <span className={compact ? "text-lg" : "text-2xl"} style={serif}>Dezembro 2026</span>
              <span className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>valores ilustrativos</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 md:gap-2">
              {WEEK.map((w) => (
                <span key={w} className="pb-1 text-center text-[11px] uppercase tracking-wider" style={{ color: "rgba(244,241,234,.4)" }}>{compact ? w[0] : w}</span>
              ))}
              {Array.from({ length: OFFSET }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: DAYS }, (_, i) => {
                const d = i + 1;
                const c = charge(d);
                return (
                  <div key={d} className={`mc-day-${d} group relative flex flex-col justify-between rounded-xl border ${compact ? "h-12 p-1" : "h-[78px] p-2"} ${c ? "cursor-default hover:z-30" : ""}`}
                    style={{ borderColor: "rgba(244,241,234,.06)", background: "rgba(244,241,234,.025)" }}>
                    <span className="text-[11px] tabular-nums" style={{ color: d === 16 ? MINT : "rgba(244,241,234,.5)" }}>{d}</span>
                    {c && (
                      <div className="mc-charge flex flex-col items-start gap-1">
                        <BrandBadge name={c.name} size={compact ? 20 : 24} />
                        {!compact && <span className="text-[10px] font-medium leading-none tabular-nums" style={{ color: PAPER }}>{isEn ? c.value.toFixed(2) : c.value.toFixed(2).replace(".", ",")}</span>}
                      </div>
                    )}
                    {c && (
                      <div className={`pointer-events-none absolute bottom-[calc(100%+8px)] z-20 w-52 translate-y-1 rounded-2xl border p-3 text-left opacity-0 shadow-2xl transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 ${tipSide(d)}`}
                        style={{ background: "#151B18", borderColor: "rgba(244,241,234,.12)" }}>
                        <div className="flex items-center gap-2">
                          <BrandBadge name={c.name} size={28} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium" style={{ color: PAPER }}>{c.name}</p>
                            <p className="text-[11px]" style={{ color: "rgba(244,241,234,.5)" }}>{isEn ? `Charges on the ${ordinal(d)} of every month` : `Cobra todo dia ${d}`}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between">
                          <span className="text-lg tabular-nums" style={{ color: PAPER }}>{brl(c.value)}</span>
                          <span className="text-[11px] tabular-nums" style={{ color: "rgba(244,241,234,.5)" }}>{brl(c.value * 12)}/ano</span>
                        </div>
                        <p className="mt-2 rounded-lg px-2 py-1 text-[11px]" style={{ background: "rgba(31,209,138,.12)", color: MINT }}>{isEn ? `Alert 3 days before, on the ${ordinal(d - 3 > 0 ? d - 3 : d)}` : `Aviso 3 dias antes, no dia ${d - 3 > 0 ? d - 3 : d}`}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
