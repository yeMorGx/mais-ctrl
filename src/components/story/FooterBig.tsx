import { Link } from "react-router-dom";
import { ArrowRight, Download } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans, serif } from "./chapters";

const COLS = [
  { t: "Produto", l: [["Planos", "/pricing"], ["Baixar para Android", "/download"], ["Novidades", "/changelog"], ["Entrar", "/auth"]] },
  { t: "Ajuda", l: [["Suporte", "/support"], ["Programa de afiliados", "/affiliates"]] },
  { t: "Legal", l: [["Termos de uso", "/terms"], ["Privacidade", "/privacy"]] },
];

/** Rodapé com CTA, colunas de links e o nome gigante no fim (estilo footer.design). */
export const FooterBig = () => (
  <footer className="relative overflow-hidden px-5 pt-24 md:px-10 md:pt-32" style={{ background: INK, color: PAPER, ...sans }}>
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col justify-between gap-10 rounded-[2rem] border p-8 md:flex-row md:items-end md:p-12" style={{ borderColor: "rgba(244,241,234,.12)", background: "rgba(244,241,234,.03)" }}>
        <div>
          <h2 className="text-[clamp(2.2rem,4.5vw,4rem)] leading-[1] tracking-[-0.02em]" style={serif}>Crie sua conta grátis.</h2>
          <p className="mt-3 max-w-md text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>Até 5 assinaturas sem pagar nada. Sem cartão de crédito pra começar.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="/auth" className="mag inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
            Começar agora <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/download" className="inline-flex items-center justify-center gap-2 rounded-full border px-7 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
            <Download className="h-4 w-4" /> Android
          </Link>
        </div>
      </div>

      <div className="mt-20 grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link to="/" className="flex items-center gap-2"><LogoMark className="h-7 w-7" /><span className="text-lg font-semibold">MaisCtrl</span></Link>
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
        <span>© {new Date().getFullYear()} MaisCtrl</span>
        <span>Marcas citadas pertencem aos seus donos e não têm parceria com o +Ctrl.</span>
      </div>
    </div>
    <p aria-hidden className="pointer-events-none mt-6 select-none whitespace-nowrap text-center leading-[0.78] tracking-[-0.05em]"
      style={{ ...serif, fontSize: "clamp(5rem, 22vw, 22rem)", background: `linear-gradient(180deg, ${PAPER}26, transparent 85%)`, WebkitBackgroundClip: "text", color: "transparent" }}>
      MaisCtrl
    </p>
  </footer>
);
