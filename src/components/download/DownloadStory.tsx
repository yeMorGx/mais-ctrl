import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CORAL, INK, MINT, PAPER, serif } from "@/components/story/chapters";
import { InstallmentsScreen, MonthScreen, NoticeScreen, Screen, ShareScreen } from "./AppScreens";

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS: { k: string; t: ReactNode; d: string; screen: (pinned: boolean) => ReactNode; glow: string }[] = [
  { k: "Abriu, viu", t: <>Quanto sai no mês, <i style={{ color: MINT }}>antes</i> de sair.</>, d: "Cada assinatura com o dia da cobrança e o total do mês no topo. Sem planilha.", screen: () => <MonthScreen />, glow: MINT },
  { k: "Avisa antes", t: <>O aviso chega <i style={{ color: MINT }}>antes</i> da cobrança.</>, d: "Por e-mail ou WhatsApp, com quantos dias de antecedência você escolher. Dá tempo de cancelar o que não usa.", screen: () => <NoticeScreen play={false} />, glow: MINT },
  { k: "Divide", t: <>Dividiu a assinatura? Cada um vê <i style={{ color: MINT }}>a sua parte</i>.</>, d: "No +Share você chama as pessoas pelo WhatsApp e marca quem já pagou.", screen: () => <ShareScreen />, glow: CORAL },
  { k: "Parcelas", t: <>Toda parcela, com a data em que <i style={{ color: MINT }}>acaba</i>.</>, d: "Quanto falta pagar de cada compra e em que mês a fatura fica mais leve.", screen: (pinned) => <InstallmentsScreen scrubbed={pinned} />, glow: MINT },
];

const Kicker = ({ n, k }: { n: number; k: string }) => (
  <div className="flex items-center gap-3 text-xs uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
    <span style={{ color: CORAL }}>0{n}</span><span className="h-px w-10 bg-current opacity-40" /><span>{k}</span>
  </div>
);

/** Computador: a tela fica parada e troca de capítulo enquanto você rola. */
const Pinned = () => {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const texts = gsap.utils.toArray<HTMLElement>(".ds-text");
      const screens = gsap.utils.toArray<HTMLElement>(".ds-screen");
      const dots = gsap.utils.toArray<HTMLElement>(".ds-dot");
      gsap.set([...texts.slice(1), ...screens.slice(1)], { autoAlpha: 0 });
      gsap.set(texts.slice(1), { y: 50 });
      gsap.set(screens.slice(1), { y: 80, scale: 0.94 });
      // a rolagem só escolhe o capítulo; a troca anda sozinha até o fim, então parar no meio nunca deixa a tela vazia
      const bars = gsap.utils.toArray<HTMLElement>(".ds-bar");
      let current = 0;
      const show = (next: number) => {
        if (next === current) return;
        const down = next > current;
        gsap.to([texts[current], screens[current]], { autoAlpha: 0, y: down ? -40 : 40, scale: (k) => (k === 1 ? 0.96 : 1), duration: 0.35, ease: "power2.in", overwrite: true });
        gsap.fromTo(texts[next], { autoAlpha: 0, y: down ? 40 : -40 }, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.25, ease: "power3.out", overwrite: true });
        gsap.fromTo(screens[next], { autoAlpha: 0, y: down ? 60 : -60, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, delay: 0.25, ease: "power3.out", overwrite: true });
        dots.forEach((d, k) => gsap.to(d, { scaleX: k <= next ? 1 : 0, duration: 0.4 }));
        if (next === CHAPTERS.length - 1) gsap.fromTo(bars, { width: 0 }, { width: (_k: number, b: HTMLElement) => `${b.dataset.w}%`, duration: 0.9, delay: 0.45, stagger: 0.08, ease: "power2.out" });
        current = next;
      };
      ScrollTrigger.create({
        trigger: el, start: "top top", end: `+=${CHAPTERS.length * 90}%`, pin: ".ds-pin",
        onUpdate: (st) => show(Math.min(CHAPTERS.length - 1, Math.floor(st.progress * CHAPTERS.length))),
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} style={{ background: INK, color: PAPER }}>
      <div className="ds-pin flex h-screen items-center px-10 pt-16">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[1fr_1fr] items-center gap-20">
          <div className="relative h-[320px]">
            {CHAPTERS.map((c, i) => (
              <div key={c.k} className="ds-text absolute inset-0">
                <Kicker n={i + 1} k={c.k} />
                <h2 className="mt-6 text-[clamp(2.4rem,4.4vw,4.2rem)] leading-[1.02] tracking-[-0.02em]" style={serif}>{c.t}</h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed" style={{ color: "rgba(244,241,234,.65)" }}>{c.d}</p>
              </div>
            ))}
            <div className="absolute -bottom-8 left-0 flex gap-2">
              {CHAPTERS.map((c, i) => (
                <span key={c.k} className="h-[3px] w-10 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.15)" }}>
                  <span className="ds-dot block h-full origin-left" style={{ background: MINT, transform: i === 0 ? "none" : "scaleX(0)" }} />
                </span>
              ))}
            </div>
          </div>
          <div className="relative h-[calc(100vh-120px)] max-h-[620px]">
            {CHAPTERS.map((c) => (
              <div key={c.k} className="ds-screen absolute inset-0 flex items-center justify-center"><div className="w-full max-w-[440px] origin-center [@media(max-height:760px)]:scale-[.8]"><Screen glow={c.glow}>{c.screen(true)}</Screen></div></div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/** Celular: um capítulo depois do outro, sem prender a rolagem. */
const Stacked = () => (
  <section className="space-y-24 px-5 py-20" style={{ background: INK, color: PAPER }}>
    {CHAPTERS.map((c, i) => (
      <div key={c.k}>
        <Kicker n={i + 1} k={c.k} />
        <h2 className="mt-5 text-[2.3rem] leading-[1.04] tracking-[-0.02em]" style={serif}>{c.t}</h2>
        <p className="mt-4 text-[16px] leading-relaxed" style={{ color: "rgba(244,241,234,.65)" }}>{c.d}</p>
        <div className="mt-10"><Screen glow={c.glow}>{c.screen(false)}</Screen></div>
      </div>
    ))}
  </section>
);

export const DownloadStory = ({ desktop }: { desktop: boolean }) => (desktop ? <Pinned /> : <Stacked />);
