import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Gift, Loader2, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";
import { getPremiumLink, redeemPremiumLink } from "@/lib/premiumLinkApi";
import { MESSAGES, cleanCode, clearPendingCode, daysLabel, saveGranted, savePendingCode, type LinkStatus } from "@/lib/premiumLink";

const muted = "rgba(244,241,234,.6)";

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
    <main className="grid min-h-screen place-items-center px-5 py-16" style={{ background: INK, color: PAPER, ...sans }}>
      <div className="w-full max-w-md text-center">
        <LogoMark className="mx-auto h-10 w-10" />
        {loading ? (
          <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin" style={{ color: MINT }} />
        ) : valid ? (
          <>
            <span className="mx-auto mt-10 grid h-16 w-16 place-items-center rounded-2xl" style={{ background: "rgba(31,209,138,.14)", color: MINT }}>
              <Gift className="h-8 w-8" />
            </span>
            <h1 className="mt-6 text-4xl leading-tight tracking-[-0.02em]" style={serif}>
              Você ganhou <span style={{ color: MINT, fontStyle: "italic" }}>{daysLabel(info!.days ?? 0)}</span> de +Premium
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed" style={{ color: muted }}>
              Assinaturas ilimitadas, relatórios, +Share, +Invest e suporte prioritário, sem cobrar nada. Depois do prazo, a conta volta para o plano grátis.
            </p>
            {message ? (
              <p className="mt-8 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(244,241,234,.18)" }}>{message}</p>
            ) : user ? (
              <button onClick={activate} disabled={busy}
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold disabled:opacity-60"
                style={{ background: MINT, color: INK }}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Ativar meu +Premium
              </button>
            ) : (
              <div className="mt-8 flex flex-col gap-3">
                <Link to="/comecar" className="inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-semibold" style={{ background: MINT, color: INK }}>
                  Criar conta e ativar
                </Link>
                <Link to="/auth" className="inline-flex items-center justify-center rounded-full border px-6 py-3.5 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
                  Já tenho conta
                </Link>
                <p className="text-xs" style={{ color: muted }}>O +Premium é ativado assim que você entrar na conta, neste mesmo aparelho.</p>
              </div>
            )}
          </>
        ) : (
          <>
            <span className="mx-auto mt-10 grid h-16 w-16 place-items-center rounded-2xl" style={{ background: "rgba(244,241,234,.08)" }}>
              <Link2Off className="h-8 w-8" style={{ color: muted }} />
            </span>
            <h1 className="mt-6 text-3xl tracking-[-0.02em]" style={serif}>Este link não vale mais</h1>
            <p className="mt-4 text-[15px] leading-relaxed" style={{ color: muted }}>
              {MESSAGES[(info!.status as Exclude<LinkStatus, "valid">)]}
            </p>
            <Link to="/" className="mt-8 inline-flex rounded-full border px-6 py-3 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>Conhecer o +Ctrl</Link>
          </>
        )}
      </div>
    </main>
  );
}
