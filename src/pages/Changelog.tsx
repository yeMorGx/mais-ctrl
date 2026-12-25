import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LogoMark } from "@/components/Logo";
import { LaunchArticle } from "@/components/news/LaunchArticle";
import { longDate, toneVars } from "@/components/news/parts";
import { FooterBig } from "@/components/story/FooterBig";
import { useAuth } from "@/hooks/useAuth";
import { markLaunchSeen, useLaunches } from "@/hooks/useLaunches";
import { isEn } from "@/i18n/lang";
import { inLang, slugOf } from "@/lib/launches";

/** Página Novidades: cada lançamento com imagem e passo a passo. */
const Changelog = () => {
  const { user } = useAuth();
  const { data, isPending, isError, refetch } = useLaunches();
  // Dois lançamentos com o mesmo nome: o mais antigo leva a versão no endereço.
  const list = useMemo(() => {
    const used = new Set<string>();
    return (data ?? []).map((l) => {
      let slug = slugOf(l);
      if (used.has(slug)) slug = `${slug}-${l.version.replace(/\W+/g, "-")}-${l.id.slice(0, 4)}`;
      used.add(slug);
      return { slug, launch: inLang(l, isEn) };
    });
  }, [data]);
  const [on, setOn] = useState("");
  // Quem leu aqui não precisa do aviso no painel.
  const qc = useQueryClient();
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !data?.length) return;
    void markLaunchSeen(userId, ...data.slice(0, 8).map((l) => l.id)).then(() => { for (const key of ["launch-unread", "launch-offer"]) void qc.invalidateQueries({ queryKey: [key, userId] }); });
  }, [userId, data, qc]);

  useEffect(() => { const before = document.title; document.title = "Novidades | +Ctrl"; return () => { document.title = before; }; }, []);
  // Link direto (/changelog#couple): a lista chega depois da página.
  useEffect(() => {
    if (!list.length) return;
    const slug = decodeURIComponent(window.location.hash.slice(1));
    if (slug) document.getElementById(slug)?.scrollIntoView();
    const read = () => {
      let now = list[0].slug;
      for (const { slug: s } of list) if ((document.getElementById(s)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.5) now = s;
      setOn(now);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [list]);
  useEffect(() => { document.querySelector(".nw-rail [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [on]);

  const jump = (e: React.MouseEvent, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, "", `#${slug}`);
    document.getElementById(slug)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="nw nw-page">
      <div className="nw-wrap" style={{ paddingTop: "var(--nw-top)" }}>
        <header className="flex items-center gap-4 pt-[calc(20px+env(safe-area-inset-top))]">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 text-xl font-semibold tracking-tight"><LogoMark className="h-7 w-7 brightness-0 invert" />MaisCtrl</Link>
          <LanguageSwitcher className="ml-auto text-sm text-white/70 hover:text-white" />
          <Link to={user ? "/dashboard" : "/auth"} className="nw-btn" style={{ background: "#F4F1EA", color: "#0A0A0A" }}>{user ? "Abrir painel" : "Entrar"}</Link>
        </header>
        <div className="nw-head">
          <h1 className="nw-serif">Novidades</h1>
          <p>O que chegou no +Ctrl e como usar cada coisa.</p>
        </div>
        {isPending ? <div className="nw-skel" aria-label="Carregando" />
          : isError ? <div className="nw-none"><p>As novidades não carregaram.</p><button type="button" className="nw-btn mt-5" style={toneVars("mint")} onClick={() => void refetch()}>Tentar de novo</button></div>
            : !list.length ? <div className="nw-none">Os próximos lançamentos aparecem aqui.</div>
              : (
                <div className="nw-cols">
                  <nav className="nw-rail" aria-label="Lançamentos">
                    {list.map(({ slug, launch: l }) => <a key={l.id} href={`#${slug}`} style={toneVars(l.tone)} aria-current={on === slug ? "true" : undefined} onClick={(e) => jump(e, slug)}><b>{l.title}</b><span>{longDate(l.at)}</span></a>)}
                  </nav>
                  <main className="nw-list">{list.map(({ slug, launch }) => <LaunchArticle key={launch.id} id={slug} launch={launch} />)}</main>
                </div>
              )}
      </div>
      <FooterBig />
    </div>
  );
};

export default Changelog;
