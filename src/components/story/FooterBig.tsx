import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Link } from "react-router-dom";
import { LogoMark } from "@/components/Logo";
import { openCookies } from "@/lib/cookies";
import { INK, PAPER, sans, serif } from "./chapters";

const COLS = [
  { t: "Produto", l: [["Planos", "/pricing"], ["Baixar para Android", "/download"], ["Ver demonstração", "/demo"], ["Novidades", "/changelog"], ["Entrar", "/auth"]] },
  { t: "Ajuda", l: [["Suporte", "/support"], ["Programa de afiliados", "/affiliates"]] },
  { t: "Legal", l: [["Termos de uso", "/terms"], ["Privacidade", "/privacy"], ["Cookies", "/cookies"]] },
];

/** Rodapé com CTA, colunas de links e o nome gigante no fim (estilo footer.design). */
export const FooterBig = () => (
  <footer className="relative overflow-hidden px-5 pt-24 md:px-10 md:pt-32" style={{ background: INK, color: PAPER, ...sans }}>
    <div className="mx-auto max-w-7xl">
      <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link to="/" className="flex items-center gap-2"><LogoMark className="h-7 w-7" /><span className="text-lg font-semibold">+Ctrl</span></Link>
          <p className="mt-4 max-w-xs text-sm" style={{ color: "rgba(244,241,234,.5)" }}>Controle de assinaturas, cartões, parcelas e dívidas.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.t}>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "rgba(244,241,234,.4)" }}>{c.t}</p>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {c.l.map(([label, to]) => (
                <li key={to}><Link to={to} className="text-white/75 transition-colors hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-16 flex flex-col justify-between gap-2 border-t pt-6 text-xs md:flex-row" style={{ borderColor: "rgba(244,241,234,.1)", color: "rgba(244,241,234,.4)" }}>
        <span className="flex items-center gap-3">© {new Date().getFullYear()} +Ctrl <LanguageSwitcher className="text-xs" /><button type="button" onClick={openCookies} className="underline-offset-2 hover:text-white hover:underline">Preferências de cookies</button></span>
        <span>Marcas citadas pertencem aos seus donos e não têm parceria com o +Ctrl.</span>
      </div>
    </div>
    <p aria-hidden className="pointer-events-none mt-6 select-none whitespace-nowrap text-center leading-[0.78] tracking-tighter"
      style={{ ...serif, fontSize: "clamp(8rem, 34vw, 34rem)", background: `linear-gradient(180deg, ${PAPER}26, transparent 85%)`, WebkitBackgroundClip: "text", color: "transparent" }}>
      +Ctrl
    </p>
  </footer>
);
