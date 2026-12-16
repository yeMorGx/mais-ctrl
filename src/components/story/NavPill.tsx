import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans } from "./chapters";

const LINKS = [
  { label: "Como funciona", id: "como-funciona" },
  { label: "Recursos", id: "recursos" },
  { label: "Planos", id: "planos" },
];

const go = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: object) => void } }).__lenis;
  if (lenis) lenis.scrollTo(el, { offset: -20 });
  else el.scrollIntoView({ behavior: "smooth" });
};

/** Navbar em pílula flutuante que encolhe ao rolar (estilo navbar.gallery). */
export const NavPill = () => {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3" style={sans}>
      <nav
        className="pointer-events-auto flex items-center gap-1 rounded-full border py-1.5 pl-4 pr-1.5 transition-all duration-500"
        style={{
          background: scrolled ? "rgba(11,16,14,.78)" : "rgba(11,16,14,.35)",
          borderColor: "rgba(244,241,234,.12)",
          backdropFilter: "blur(18px) saturate(1.4)",
          WebkitBackdropFilter: "blur(18px) saturate(1.4)",
          boxShadow: scrolled ? "0 20px 50px -20px rgba(0,0,0,.6)" : "none",
          color: PAPER,
        }}
      >
        <Link to="/" className="mr-2 flex items-center gap-2 md:mr-4">
          <LogoMark className="h-6 w-6" />
          <span className="text-[15px] font-semibold tracking-tight">MaisCtrl</span>
        </Link>
        <div className="hidden items-center md:flex">
          {LINKS.map((l) => (
            <button key={l.id} type="button" onClick={() => go(l.id)} className="rounded-full px-3.5 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white">
              {l.label}
            </button>
          ))}
          <Link to="/auth" className="rounded-full px-3.5 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white">Entrar</Link>
        </div>
        <Link to="/auth" className="mag ml-1 rounded-full px-4 py-2 text-sm font-semibold md:ml-2" style={{ background: MINT, color: INK }}>
          Começar grátis
        </Link>
      </nav>
    </div>
  );
};
