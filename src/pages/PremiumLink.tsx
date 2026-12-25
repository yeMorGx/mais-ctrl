import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Gift, Loader2, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";
import { getPremiumLink, redeemPremiumLink, type PremiumLinkInfo } from "@/lib/premiumLinkApi";
import FlexCarousel, { type FlexCarouselItem } from "@/components/reactbits/FlexCarousel";
import { isEn } from "@/i18n/lang";
import { MESSAGES, cleanCode, clearPendingCode, daysLabel, saveGranted, savePendingCode, type LinkStatus } from "@/lib/premiumLink";

const muted = "rgba(244,241,234,.6)";

// O que o +Premium libera: cartões montados por scripts/premium-cards.mjs com recortes do modo demo (dados fictícios).
const card = (name: string) => `/premium/cards/${isEn ? "en" : "pt"}/${name}.webp`;
const FEATURES: FlexCarouselItem[] = [
  { src: card("subscriptions"), title: "Sem limite de assinaturas" },
  { src: card("share"), title: "+Share: divida e veja a parte de cada um" },
  { src: card("invest"), title: "+Invest: sua carteira num lugar só" },
  { src: card("ai"), title: "Ctrl AI: pergunte sobre o seu dinheiro" },
  { src: card("analysis"), title: "Relatórios: para onde foi cada real" },
  { src: card("couple"), title: "Couple: as contas do casal juntas" },
  { src: card("cards"), title: "Cartões: fechamento, vencimento e limite" },
  { src: card("overview"), title: "Seu mês: quanto caiu, saiu e sobra" },
];

/** Página aberta pelo link de +Premium: mostra o presente e leva a pessoa a criar a conta ou ativar. */
export default function PremiumLink() {
  const { code: raw } = useParams();
  const code = cleanCode(raw);
  const { user, loading: authLoading } = useAuth();
  const [info, setInfo] = useState<PremiumLinkInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => { document.title = "Você ganhou +Premium"; }, []);

  useEffect(() => {
    if (!code) { setInfo({ status: "invalid" }); return; }
    let on = true;
    getPremiumLink(code).then((r) => {
      if (!on) return;
      setInfo(r);
    });
    return () => { on = false; };
  }, [code]);

  // Quem ainda não entrou: guarda o código para ativar depois do cadastro ou do login.
  // Quem já está logado ativa pelo botão, para não cair na conta errada sem querer.
  useEffect(() => {
    if (code && info?.status === "valid" && !authLoading && !user) savePendingCode(code);
  }, [code, info, authLoading, user]);

  const activate = async () => {
    if (!code) return;
    setBusy(true);
    try {
      const r = await redeemPremiumLink(code);
      if (r.status === "ok" && r.days && r.ends_at) {
        clearPendingCode();
        saveGranted({ days: r.days, endsAt: r.ends_at });
        window.location.replace("/dashboard");
        return;
      }
      clearPendingCode();
      setMessage(MESSAGES[r.status as keyof typeof MESSAGES] ?? "Não foi possível ativar este link.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível ativar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const loading = !info || authLoading;
  const valid = info?.status === "valid";

  return (
    <main className="min-h-screen overflow-x-clip" style={{ background: INK, color: PAPER, ...sans }}>
      {loading ? (
        <div className="grid min-h-screen place-items-center">
          <div className="text-center">
            <LogoMark className="mx-auto h-10 w-10" />
            <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin" style={{ color: MINT }} />
          </div>
        </div>
      ) : valid ? (
        <div className="relative min-h-[100svh] overflow-hidden">
          {/* o que a pessoa vai ter, passando por trás da página toda (a curva não corta nas pontas) */}
          <div className="absolute inset-x-0 z-0" style={{ top: narrow ? 52 : 16, height: "100svh" }}>
            <FlexCarousel
              items={FEATURES}
              preset="liquid"
              intro="rise"
              fit="natural"
              cardHeight={narrow ? 0.39 : 0.47}
              lensWidth={narrow ? 1.25 : undefined}
              bend={narrow ? 0.22 : undefined}
              gap={narrow ? 12 : 18}
              radius={22}
              squeeze={0.15}
              autoplay
              interval={3.2}
              captions={false}
              captureWheel={false}
              ariaLabel="O que o +Premium libera"
            />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[300px]" style={{ background: `linear-gradient(${INK} 0, ${INK} 62%, transparent)` }} />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[200px]" style={{ background: `linear-gradient(transparent, ${INK} 52%)` }} />

          <div className="pointer-events-none relative z-10 flex min-h-[100svh] flex-col justify-between py-8">
            <div className="mx-auto w-full max-w-md px-5 text-center">
              <LogoMark className="mx-auto h-9 w-9" />
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
                <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: "rgba(31,209,138,.14)", color: MINT }}>
                  <Gift className="h-4 w-4" /> Presente
                </span>
                {info!.sender_name && (
                  <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: muted }}>
                    Enviado por
                    {info!.sender_avatar ? (
                      <img src={info!.sender_avatar} alt="" className="h-6 w-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold" style={{ background: "rgba(244,241,234,.12)", color: PAPER }}>
                        {info!.sender_name.trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="font-semibold" style={{ color: PAPER }}>{info!.sender_name}</span>
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-[2.15rem] leading-tight tracking-[-0.02em] sm:text-4xl" style={serif}>
                Você ganhou <span style={{ color: MINT, fontStyle: "italic" }}>{daysLabel(info!.days ?? 0)}</span> de +Premium
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed" style={{ color: muted }}>
                Tudo do +Premium, sem cobrar nada. Arraste para ver o que entra.
              </p>
            </div>

            <div className="pointer-events-auto mx-auto w-full max-w-md px-5 text-center">
              {message ? (
                <p className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(244,241,234,.18)", background: INK }}>{message}</p>
              ) : user ? (
                <button onClick={activate} disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold disabled:opacity-60"
                  style={{ background: MINT, color: INK }}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Ativar meu +Premium
                </button>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <Link to="/comecar" className="inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
                    Criar conta e ativar
                  </Link>
                  <Link to="/auth" className="inline-flex items-center justify-center rounded-full border px-6 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)", background: INK }}>
                    Já tenho conta
                  </Link>
                </div>
              )}
              <p className="mt-3 text-xs" style={{ color: muted }}>
                {user ? "Depois do prazo, a conta volta para o plano grátis." : "Ativa ao entrar na conta, neste aparelho. Depois do prazo, volta para o plano grátis."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid min-h-screen place-items-center px-5 py-16">
          <div className="w-full max-w-md text-center">
            <LogoMark className="mx-auto h-10 w-10" />
            <span className="mx-auto mt-10 grid h-16 w-16 place-items-center rounded-2xl" style={{ background: "rgba(244,241,234,.08)" }}>
              <Link2Off className="h-8 w-8" style={{ color: muted }} />
            </span>
            <h1 className="mt-6 text-3xl tracking-[-0.02em]" style={serif}>Este link não vale mais</h1>
            <p className="mt-4 text-[15px] leading-relaxed" style={{ color: muted }}>
              {MESSAGES[(info!.status as Exclude<LinkStatus, "valid">)]}
            </p>
            <Link to="/" className="mt-8 inline-flex rounded-full border px-6 py-3 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>Conhecer o +Ctrl</Link>
          </div>
        </div>
      )}
    </main>
  );
}
