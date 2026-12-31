import { lazy, Suspense, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/use-toast";
import { Box, Panel } from "./parts";

/** Traz o three.js junto: só baixa para quem tem assinatura e abre o Plano. */
const ChromeLogo = lazy(() => import("@/components/ChromeLogo"));

export type PlanInfo = { tier: "free" | "basic" | "premium" | "lifetime"; endsAt: string | null; canceled: boolean; hasStripe: boolean };

const NAME = { free: "Plano Free", basic: "+Essential", premium: "+Premium", lifetime: "+Premium vitalício" };
const BENEFITS = ["Assinaturas ilimitadas", "+Share: divida assinaturas", "+Invest: carteira e proventos", "200 perguntas à Ctrl AI por semana", "Couple: as contas do casal", "Relatórios"];

export const PlanPanel = ({ plan, checking, onCheck }: { plan: PlanInfo; checking: boolean; onCheck: () => void }) => {
  const navigate = useNavigate();
  const { invokeFunction } = useSession();
  const { toast } = useToast();
  const [opening, setOpening] = useState(false);
  const end = plan.endsAt && new Date(plan.endsAt).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const paid = plan.tier === "basic" || plan.tier === "premium";

  const portal = async () => {
    setOpening(true);
    const { data } = await invokeFunction<{ url?: string }>("customer-portal");
    setOpening(false);
    if (data?.url) window.location.assign(data.url);
    else toast({ title: "Não deu para abrir o portal de pagamento", description: "Tente de novo daqui a pouco.", variant: "destructive" });
  };

  return (
    <Panel title="Plano">
      <Box className="flex flex-col-reverse gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-5">
          <div>
            <p className="text-2xl font-semibold">{NAME[plan.tier]}</p>
            {paid && end && <p className={plan.canceled ? "mt-1 text-sm text-warning" : "mt-1 text-sm text-muted-foreground"}>{plan.canceled ? `Cancelado. Você usa até ${end}.` : `Renova em ${end}`}</p>}
            {plan.tier === "lifetime" && <p className="mt-1 text-sm text-muted-foreground">Sem cobrança e sem data para acabar.</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            {(plan.tier === "free" || plan.tier === "basic") && <Button className="rounded-full" onClick={() => navigate("/pricing")}>Ver planos</Button>}
            {paid && plan.hasStripe && (
              <Button variant="outline" className="rounded-full" disabled={opening} onClick={portal}>
                {opening ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
                {plan.canceled ? "Voltar a assinar" : "Trocar, cancelar ou ver recibos"}
              </Button>
            )}
            <Button variant="ghost" className="rounded-full" disabled={checking} onClick={onCheck}>{checking ? "Verificando..." : "Já paguei e não mudou"}</Button>
          </div>
        </div>
        {plan.tier !== "free" && (
          <div className="h-36 w-36 shrink-0 self-center">
            <Suspense fallback={null}><ChromeLogo metal={plan.tier === "basic" ? "silver" : "gold"} className="h-full w-full" /></Suspense>
          </div>
        )}
      </Box>
      <Box>
        <p className="text-[15px] font-medium">O que tem no +Premium</p>
        <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          {BENEFITS.map((b) => <li key={b} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{b}</li>)}
        </ul>
      </Box>
    </Panel>
  );
};
