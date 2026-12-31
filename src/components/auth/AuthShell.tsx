import { shot } from "@/i18n/shots";
import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import Silk from "@/components/reactbits/Silk";
import { BrandBadge } from "@/components/story/brands";
import { DEEP, INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";

/** Moldura das telas de conta: formulário à esquerda, painel real do app à direita (só no computador). */
export const AuthShell = ({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) => (
  <div className="min-h-svh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" style={{ background: INK, color: PAPER, ...sans }}>
    <div className="flex min-h-svh flex-col px-6 py-6 sm:px-10">
      <header className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark className="h-7 w-7" />
          <span className="text-lg font-semibold tracking-tight">+Ctrl</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm transition-colors hover:text-white" style={{ color: "rgba(244,241,234,.55)" }}>
          <ArrowLeft className="h-4 w-4" /> Voltar ao site
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-8">
        <h1 className="text-[2.75rem] leading-none tracking-[-0.02em] sm:text-[3.25rem]" style={serif}>{title}</h1>
        <p className="mt-3 text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>{subtitle}</p>
        <div className="mt-9">{children}</div>
        {footer && <div className="mt-8 text-sm" style={{ color: "rgba(244,241,234,.6)" }}>{footer}</div>}
      </main>

      <p className="text-center text-xs lg:text-left" style={{ color: "rgba(244,241,234,.4)" }}>
        Ao continuar, você confirma que tem 18 anos ou mais e concorda com os{" "}
        <Link to="/terms" className="underline underline-offset-2 hover:text-white">Termos de Serviço</Link> e a{" "}
        <Link to="/privacy" className="underline underline-offset-2 hover:text-white">Política de Privacidade</Link>.
      </p>
    </div>

    <ProductPanel />
  </div>
);

const ProductPanel = () => (
  <aside className="relative m-3 hidden overflow-hidden rounded-4xl lg:block" style={{ background: DEEP }}>
    <div className="absolute inset-0 opacity-70">
      <Silk color={DEEP} sheenColor={MINT} speed={0.5} scale={1.1} rotation={-0.35} />
    </div>
    <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 70% 100%, rgba(11,16,14,.85), rgba(11,16,14,.2) 60%)" }} />

    <div className="relative flex h-full flex-col justify-end p-12">
      <div className="relative mb-12" style={{ perspective: 1400 }}>
        <div className="overflow-hidden rounded-2xl border shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]"
          style={{ borderColor: "rgba(244,241,234,.12)", background: INK, transform: "rotateY(-10deg) rotateX(6deg)", transformOrigin: "left center" }}>
          <div className="flex items-center gap-1.5 border-b px-4 py-3" style={{ borderColor: "rgba(244,241,234,.08)" }}>
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
            <span className="ml-3 rounded-md px-3 py-0.5 text-[11px]" style={{ background: "rgba(244,241,234,.06)", color: "rgba(244,241,234,.45)" }}>maisctrl.com/dashboard</span>
          </div>
          <img src={shot("d-overview")} alt="Painel do +Ctrl com assinaturas, cartões e totais do mês" className="block w-full" />
        </div>

        <Chip className="-left-6 top-[38%]"><BrandBadge name="Netflix" size={32} /><span><b className="block text-[13px]">Netflix vence amanhã</b><span className="text-xs opacity-60">R$ 55,90 no cartão Nubank</span></span></Chip>
        <Chip className="-right-4 -top-6"><BrandBadge name="Spotify" size={32} /><span><b className="block text-[13px]">Spotify dividido em 4</b><span className="text-xs opacity-60">R$ 5,47 por pessoa</span></span></Chip>
      </div>

      <p className="max-w-md text-[1.9rem] leading-[1.1] tracking-[-0.01em]" style={serif}>
        Assinaturas, cartões e parcelas <em style={{ color: MINT }}>no mesmo painel</em>, com aviso antes de cada cobrança.
      </p>
    </div>
  </aside>
);

const Chip = ({ className, children }: { className: string; children: ReactNode }) => (
  <div className={`absolute flex items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-2xl backdrop-blur-md ${className}`}
    style={{ background: "rgba(11,16,14,.82)", borderColor: "rgba(244,241,234,.12)", color: PAPER }}>
    {children}
  </div>
);

/* ---------- campos ---------- */

export const fieldClass =
  "h-12 w-full rounded-xl border border-white/10 bg-white/4 px-4 text-base text-[#F4F1EA] md:text-[15px] outline-hidden transition placeholder:text-white/30 focus:border-[#1FD18A]/60 focus:bg-white/6 focus:ring-4 focus:ring-[#1FD18A]/10 disabled:opacity-50";

export const Field = ({ label, htmlFor, aside, children, hint }: { label: string; htmlFor: string; aside?: ReactNode; children: ReactNode; hint?: ReactNode }) => (
  <div className="space-y-2">
    <div className="flex items-baseline justify-between">
      <label htmlFor={htmlFor} className="text-sm font-medium" style={{ color: "rgba(244,241,234,.85)" }}>{label}</label>
      {aside}
    </div>
    {children}
    {hint}
  </div>
);

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className = "", ...p }, ref) => (
  <input ref={ref} {...p} className={`${fieldClass} ${className}`} />
));
TextInput.displayName = "TextInput";

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((p, ref) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input ref={ref} {...p} type={show ? "text" : "password"} className={`${fieldClass} pr-12`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Esconder senha" : "Mostrar senha"}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-white/40 transition-colors hover:text-white">
        {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";

export const PrimaryButton = ({ children, className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...p}
    className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition hover:brightness-110 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    style={{ background: MINT, color: INK }}>
    {children}
  </button>
);

export const TextButton = ({ children, className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...p} className={`text-sm font-medium transition-colors hover:text-white ${className}`} style={{ color: MINT }}>
    {children}
  </button>
);

/** Só aceita caminhos internos (/algo), nunca outro site. */
export const safeRedirect = (raw: string | null, fallback = "/dashboard") => {
  if (!raw) return fallback;
  return raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : fallback;
};
