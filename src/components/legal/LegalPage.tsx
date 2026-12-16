import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { CORAL, DEEP, SURFACE, INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Página de texto legal no visual da landing: índice fixo à esquerda, texto em papel claro. */
export const LegalPage = ({ kicker, title, updated, summary, sections, other }: {
  kicker: string;
  title: string;
  updated: string;
  summary: string[];
  sections: LegalSection[];
  other: { to: string; label: string };
}) => {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const target = hash && document.getElementById(hash);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [sections]);

  return (
    <div style={{ background: PAPER, color: INK, ...sans }} className="min-h-screen">
      <header style={{ background: INK, color: PAPER }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <span className="text-lg font-semibold tracking-tight">MaisCtrl</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm transition-colors hover:text-white" style={{ color: "rgba(244,241,234,.55)" }}>
            <ArrowLeft className="h-4 w-4" /> Voltar ao site
          </Link>
        </div>
        <div className="mx-auto max-w-6xl px-6 pb-16 pt-10 md:pb-20 md:pt-14">
          <p className="text-xs uppercase tracking-[0.22em]" style={{ color: MINT }}>{kicker}</p>
          <h1 className="mt-4 text-[3rem] leading-[0.95] tracking-[-0.02em] md:text-[5rem]" style={serif}>{title}</h1>
          <p className="mt-5 text-sm" style={{ color: "rgba(244,241,234,.5)" }}>Última atualização: {updated}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 md:py-20 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label="Seções">
          <ol className="sticky top-8 space-y-1 border-l" style={{ borderColor: "rgba(10,10,10,.1)" }}>
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors"
                  style={{ borderColor: active === s.id ? DEEP : "transparent", color: active === s.id ? INK : "rgba(10,10,10,.5)", fontWeight: active === s.id ? 600 : 400 }}>
                  <span className="mr-2 tabular-nums opacity-50">{String(i + 1).padStart(2, "0")}</span>{s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="max-w-[68ch]">
          <section className="rounded-3xl p-7 md:p-8" style={{ background: SURFACE, color: PAPER }}>
            <h2 className="text-2xl" style={serif}>Resumo rápido</h2>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed" style={{ color: "rgba(244,241,234,.85)" }}>
              {summary.map((t) => (
                <li key={t} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: MINT }} />{t}</li>
              ))}
            </ul>
            <p className="mt-5 text-xs" style={{ color: "rgba(244,241,234,.5)" }}>O resumo ajuda a ler, mas o que vale é o texto completo abaixo.</p>
          </section>

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-8 border-b py-10 last:border-0" style={{ borderColor: "rgba(10,10,10,.08)" }}>
              <p className="text-xs tabular-nums tracking-[0.2em]" style={{ color: "rgba(10,10,10,.4)" }}>{String(i + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 text-[2rem] leading-tight tracking-[-0.01em]" style={serif}>{s.title}</h2>
              <div className="legal-body mt-4 space-y-4 text-[16px] leading-[1.7]" style={{ color: "rgba(10,10,10,.78)" }}>{s.body}</div>
            </section>
          ))}

          <div className="mt-10 flex flex-wrap gap-3 text-sm">
            <Link to={other.to} className="rounded-full border px-5 py-2.5 font-medium transition-colors hover:bg-black/5" style={{ borderColor: "rgba(10,10,10,.15)" }}>{other.label}</Link>
            <Link to="/support" className="rounded-full border px-5 py-2.5 font-medium transition-colors hover:bg-black/5" style={{ borderColor: "rgba(10,10,10,.15)" }}>Falar com o suporte</Link>
          </div>
        </article>
      </div>
    </div>
  );
};

/* peças de texto */
export const UL = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-2 pl-5 marker:text-[#0C3B2C]">{children}</ul>;
export const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold" style={{ color: INK }}>{children}</strong>;

/** Informação que o Gabriel ainda precisa passar. Aparece destacada pra não ir pro ar sem querer. */
export const Pending = ({ children }: { children: ReactNode }) => (
  <mark className="rounded px-1.5 py-0.5 text-[0.9em] font-medium" style={{ background: "rgba(255,91,58,.15)", color: CORAL }}>[A definir: {children}]</mark>
);
