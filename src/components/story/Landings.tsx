import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { INK, MINT, Nav, PAPER, Pricing, DEEP, sans, serif, useSmoothScroll, Reveal } from "./chapters";
import { BrandMarquee } from "./BrandMarquee";
import { CursorSwarm } from "./CursorSwarm";
import { StackCards, FEATURE_CARDS } from "./StackCards";
import { WordReveal } from "./WordReveal";
import { HeroProduct } from "./HeroProduct";
import { ScareNotifications } from "./ScareNotifications";
import { ScreensShowcase, ScreensCarousel } from "./ScreensShowcase";
import { FooterBig } from "./FooterBig";
import { MonthCalendar } from "./MonthCalendar";
import { LightSheet } from "./LightSheet";

const Brands = ({ dark = false }: { dark?: boolean }) => (
  <section className="py-28 md:py-40" style={{ background: dark ? INK : PAPER, color: dark ? PAPER : INK, ...sans }}>
    <div className="mx-auto mb-14 max-w-6xl px-5 md:px-10">
      <Reveal>
        <h2 className="max-w-3xl text-[clamp(2.2rem,5vw,4.6rem)] leading-[1] tracking-[-0.02em]" style={serif}>
          Netflix, Spotify, iCloud, YouTube…{" "}
          <span style={{ color: DEEP, fontStyle: "italic" }}>você digita o nome e o +Ctrl já reconhece a marca.</span>
        </h2>
      </Reveal>
    </div>
    <BrandMarquee dark={dark} />
    <p className="mx-auto mt-10 max-w-6xl px-5 text-xs opacity-50 md:px-10">
      As marcas aparecem só pra ilustrar o que dá pra controlar. Elas pertencem aos seus donos e não têm parceria com o +Ctrl.
    </p>
  </section>
);

/** Botões magnéticos: puxam um pouco na direção do mouse. */
const useMagnetic = () => {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".mag"));
    const off: (() => void)[] = [];
    els.forEach((el) => {
      el.style.transition = "transform .35s cubic-bezier(.22,1,.36,1)";
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * 0.3}px, ${y * 0.4}px)`;
      };
      const leave = () => (el.style.transform = "");
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      off.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); });
    });
    return () => off.forEach((f) => f());
  }, []);
};

export const DesktopLanding = () => {
  useSmoothScroll();
  useMagnetic();
  return (
    <main className="overflow-x-clip" style={{ background: INK }}>
      <Nav />
      <HeroProduct />
      <MonthCalendar />
      <ScareNotifications />
      <LightSheet>
        <Brands />
        <ScreensShowcase />
        <CursorSwarm />
        <StackCards />
      </LightSheet>
      <WordReveal />
      <Pricing />
      <FooterBig />
    </main>
  );
};

const MobileFeatures = () => (
  <section id="recursos" className="px-5 pb-24" style={{ background: PAPER, color: INK, ...sans }}>
    <p className="mb-6 pt-20 text-xs uppercase tracking-[0.22em] opacity-50">04 · No dia a dia</p>
    <div className="space-y-4">
      {FEATURE_CARDS.map((f) => (
        <Reveal key={f.title}>
          <div className="rounded-[2rem] border p-7" style={{ background: f.bg, color: f.fg, borderColor: "rgba(10,10,10,.1)" }}>
            <span className="block [&_svg]:h-12 [&_svg]:w-12">{f.icon}</span>
            <h3 className="mt-8 text-4xl tracking-[-0.02em]" style={serif}>{f.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed opacity-70">{f.text}</p>
          </div>
        </Reveal>
      ))}
    </div>
  </section>
);

const StickyCta = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className="fixed inset-x-3 bottom-3 z-50 transition-all duration-500" style={{ transform: show ? "translateY(0)" : "translateY(140%)", ...sans }}>
      <Link to="/comecar" className="flex items-center justify-between rounded-full py-2 pl-6 pr-2 shadow-2xl" style={{ background: INK, color: PAPER, border: "1px solid rgba(244,241,234,.15)" }}>
        <span className="text-sm"><b>Grátis</b> até 5 assinaturas</span>
        <span className="flex items-center gap-1 rounded-full px-4 py-2.5 text-sm font-semibold" style={{ background: MINT, color: INK }}>
          Começar <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    </div>
  );
};

export const MobileLanding = () => (
  <main className="overflow-x-clip" style={{ background: INK }}>
    <Nav />
    <HeroProduct mobile />
    <MonthCalendar compact />
    <ScareNotifications pin={false} />
    <LightSheet>
      <Brands />
      <ScreensCarousel />
      <MobileFeatures />
    </LightSheet>
    <WordReveal />
    <Pricing />
    <FooterBig />
    <StickyCta />
  </main>
);
