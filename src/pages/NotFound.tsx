import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";

const muted = "rgba(244,241,234,.6)";

/** Endereço que não existe no site. */
const NotFound = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = "Página não encontrada · +Ctrl";
  }, []);

  return (
    <main className="relative grid min-h-[100svh] place-items-center overflow-hidden px-5 py-16" style={{ background: INK, color: PAPER, ...sans }}>
      <div aria-hidden className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(700px 420px at 50% 0%, rgba(31,209,138,.16), transparent 70%)" }} />
      <div className="relative w-full max-w-md text-center">
        <Link to="/" aria-label="+Ctrl"><LogoMark className="mx-auto h-10 w-10" /></Link>
        <p className="mt-10 text-[clamp(6rem,24vw,9rem)] leading-none tracking-[-0.04em]" style={{ ...serif, color: MINT }}>404</p>
        <h1 className="mt-4 text-3xl tracking-[-0.02em]" style={serif}>Esta página não existe</h1>
        <p className="mt-3 text-[15px] leading-relaxed" style={{ color: muted }}>
          O endereço pode ter mudado ou foi digitado errado.
        </p>
        <p className="mt-2 truncate text-xs" style={{ color: "rgba(244,241,234,.38)" }}>{pathname}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
            <ArrowLeft className="h-4 w-4" /> Voltar ao início
          </Link>
          <Link to="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
            <LayoutDashboard className="h-4 w-4" /> Abrir meu painel
          </Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
