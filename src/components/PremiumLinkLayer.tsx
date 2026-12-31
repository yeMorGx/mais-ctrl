import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Gift, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isDemo } from "@/demo/install";
import { placeOf } from "@/components/dashboard/shell/sections";
import { getPremiumLink, redeemPremiumLink } from "@/lib/premiumLinkApi";
import {
  MESSAGES, clearPendingCode, daysLabel, readPendingCode, saveGranted, takeGranted, type Granted,
} from "@/lib/premiumLink";

const PUBLIC_PATHS = ["/", "/auth", "/comecar"];

const Card = ({ title, text, onClose }: { title: string; text: string; onClose: () => void }) => (
  <div className="fixed inset-x-3 bottom-3 z-[70] mx-auto flex max-w-md items-start gap-3 rounded-2xl border p-4 shadow-2xl sm:bottom-5"
    style={{ background: "#0B100E", color: "#F4F1EA", borderColor: "rgba(31,209,138,.35)" }}>
    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: "rgba(31,209,138,.14)", color: "#1FD18A" }}>
      <Gift className="h-5 w-5" />
    </span>
    <div className="min-w-0 flex-1 text-left">
      <p className="text-[14px] font-semibold">{title}</p>
      <p className="mt-0.5 text-[13px] leading-snug" style={{ color: "rgba(244,241,234,.7)" }}>{text}</p>
    </div>
    <button onClick={onClose} aria-label="Fechar" className="rounded-md p-1 opacity-70 hover:opacity-100"><X className="h-4 w-4" /></button>
  </div>
);

/**
 * Faz o link de +Premium andar sozinho: resgata assim que a pessoa entra na conta e mostra a faixa
 * antes (convite a criar a conta) e depois (+Premium ativo e até quando).
 */
export const PremiumLinkLayer = () => {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const [pendingDays, setPendingDays] = useState<number | null>(null);
  const [granted, setGranted] = useState<Granted | null>(null);
  const [closed, setClosed] = useState(false);

  // faixa de "você veio por um link": só para quem ainda não entrou, nas páginas públicas
  useEffect(() => {
    if (isDemo || loading || user) { setPendingDays(null); return; }
    const code = readPendingCode();
    if (!code) { setPendingDays(null); return; }
    let on = true;
    getPremiumLink(code).then((r) => {
      if (!on) return;
      if (r.status === "valid" && r.days) setPendingDays(r.days);
      else { setPendingDays(null); if (r.status !== "valid") clearPendingCode(); }
    });
    return () => { on = false; };
  }, [loading, user, pathname]);

  // resgate automático depois do login ou do cadastro (a página /premium/ resgata sozinha pelo botão)
  useEffect(() => {
    if (isDemo || loading || !user || pathname.startsWith("/premium/")) return;
    const code = readPendingCode();
    if (!code) return;
    let on = true;
    redeemPremiumLink(code)
      .then((r) => {
        if (!on) return;
        clearPendingCode();
        if (r.status === "ok" && r.days && r.ends_at) {
          saveGranted({ days: r.days, endsAt: r.ends_at });
          window.location.replace("/dashboard");
        } else {
          toast.message(MESSAGES[r.status as keyof typeof MESSAGES] ?? "Não foi possível ativar o link.");
        }
      })
      .catch(() => { /* mantém o código guardado: tenta de novo na próxima abertura */ });
    return () => { on = false; };
  }, [loading, user, pathname]);

  // faixa de "+Premium ativo", uma vez, no painel
  useEffect(() => {
    const g = placeOf(pathname) ? takeGranted() : null;
    if (g) setGranted(g);
  }, [pathname]);

  if (closed) return null;
  if (granted) {
    const end = new Date(granted.endsAt).toLocaleDateString("pt-BR");
    return <Card title="Seu +Premium está ativo" text={`Por ${daysLabel(granted.days)}, até ${end}. Depois disso a conta volta para o plano grátis.`} onClose={() => setClosed(true)} />;
  }
  if (pendingDays && PUBLIC_PATHS.includes(pathname)) {
    return <Card title={`Você ganhou ${daysLabel(pendingDays)} de +Premium`} text="Crie sua conta ou entre neste aparelho que o +Premium é ativado na hora." onClose={() => setClosed(true)} />;
  }
  return null;
};
