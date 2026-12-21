import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Gift, Loader2, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";
import { getPremiumLink, redeemPremiumLink } from "@/lib/premiumLinkApi";
import FlexCarousel, { type FlexCarouselItem } from "@/components/reactbits/FlexCarousel";
import { isEn } from "@/i18n/lang";
import { MESSAGES, cleanCode, clearPendingCode, daysLabel, saveGranted, savePendingCode, type LinkStatus } from "@/lib/premiumLink";

const muted = "rgba(244,241,234,.6)";

// O que o +Premium libera, com fotos reais do modo demo (scripts/premium-shots.mjs, dados fictícios).
const shot = (name: string) => `/premium/${isEn ? "en" : "pt"}/${name}.webp`;
const FEATURES: FlexCarouselItem[] = [
  { src: shot("subscriptions"), title: "Assinaturas ilimitadas", subtitle: "O plano grátis para em 5", alt: "Lista de assinaturas no +Ctrl" },
  { src: shot("share"), title: "+Share", subtitle: "Divida assinaturas e veja a parte de cada um", alt: "Assinaturas divididas no +Share" },
  { src: shot("invest"), title: "+Invest", subtitle: "Carteira, cotações e proventos", alt: "Carteira de investimentos no +Invest" },
  { src: shot("ai"), title: "Ctrl AI", subtitle: "Pergunte sobre o seu dinheiro", alt: "Conversa com a Ctrl AI" },
  { src: shot("analysis"), title: "Relatórios", subtitle: "Para onde foi cada real do mês", alt: "Relatório de gastos do período" },
  { src: shot("couple"), title: "+2", subtitle: "As contas do casal num lugar só", alt: "Espaço do casal no +2" },
  { src: shot("cards"), title: "Cartões e faturas", subtitle: "Faturas, parcelas e limites", alt: "Cartões de crédito cadastrados" },
  { src: shot("overview"), title: "Seu mês", subtitle: "Quanto caiu, quanto saiu e quanto sobra", alt: "Resumo do mês no painel" },
];

/** Página aberta pelo link de +Premium: mostra o presente e leva a pessoa a criar a conta ou ativar. */
export default function PremiumLink() {
  const { code: raw } = useParams();
  const code = cleanCode(raw);
  const { user, loading: authLoading } = useAuth();
  const [info, setInfo] = useState<{ status: LinkStatus; days?: number } | null>(null);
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
        <div className="flex min-h-screen flex-col py-10">
          <div className="mx-auto w-full max-w-md px-5 text-center">
            <LogoMark className="mx-auto h-10 w-10" />
            <span className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: "rgba(31,209,138,.14)", color: MINT }}>
              <Gift className="h-4 w-4" /> Presente
            </span>
            <h1 className="mt-4 text-4xl leading-tight tracking-[-0.02em]" style={serif}>
              Você ganhou <span style={{ color: MINT, fontStyle: "italic" }}>{daysLabel(info!.days ?? 0)}</span> de +Premium
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed" style={{ color: muted }}>
              Tudo do +Premium, sem cobrar nada. Arraste para ver o que entra.
            </p>
          </div>

          {/* o que a pessoa vai ter, passando no meio da tela */}
          <div className="relative mt-2 w-full" style={{ height: "clamp(340px, 46vh, 560px)" }}>
            <FlexCarousel
              items={FEATURES}
              preset="liquid"
              intro="rise"
              fit="natural"
              cardHeight={0.56}
              gap={14}
              radius={18}
              squeeze={0.2}
              autoplay
              interval={3}
              captions
              captureWheel={false}
              ariaLabel="O que o +Premium libera"
            />
          </div>

          <div className="mx-auto w-full max-w-md px-5 pt-3 text-center">
            {message ? (
              <p className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(244,241,234,.18)" }}>{message}</p>
            ) : user ? (
              <button onClick={activate} disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold disabled:opacity-60"
                style={{ background: MINT, color: INK }}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Ativar meu +Premium
              </button>
            ) : (
              <div className="flex flex-col gap-3">
                <Link to="/comecar" className="inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
                  Criar conta e ativar
                </Link>
                <Link to="/auth" className="inline-flex items-center justify-center rounded-full border px-6 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
                  Já tenho conta
                </Link>
                <p className="text-xs" style={{ color: muted }}>O +Premium é ativado assim que você entrar na conta, neste mesmo aparelho.</p>
              </div>
            )}
            <p className="mt-4 text-xs" style={{ color: muted }}>Depois do prazo, a conta volta para o plano grátis.</p>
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
