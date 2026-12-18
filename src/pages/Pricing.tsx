import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, type CarouselItem } from "@/components/reactbits/Carousel";
import { DashboardHeader } from "@/components/DashboardHeader";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MONTHLY_PRICE_ID = "price_1SEa8gRx6z0kwL9Sc54pVBXG";
const ANNUAL_PRICE_ID = "price_1SEGLYRx6z0kwL9Seel9fua1";

/* mesma tipografia da landing: serifa nos títulos e preços, Geist no texto */
const serif = { fontFamily: "'Instrument Serif', Georgia, serif" } as const;
const sans = { fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" } as const;

const Pricing = () => {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<"monthly" | "annual">("annual");
  const isAnnual = plan === "annual";
  const { toast } = useToast();
  
  const premiumFeatures = [
    "Assinaturas ilimitadas",
    "Relatórios detalhados em PDF",
    "Notificações inteligentes",
    "Análise financeira avançada",
    "+Share - Compartilhe assinaturas",
    "Gráficos e insights",
    "Calendário de pagamentos",
    "Suporte prioritário",
    "Exportação Excel/PDF",
    "Backup automático",
  ];

  const handleSubscribe = async () => {
    try {
      setLoading(true);
      const priceId = isAnnual ? ANNUAL_PRICE_ID : MONTHLY_PRICE_ID;
      const trialDays = isAnnual ? 3 : 0;
      
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { priceId, trialDays }
      });

      if (error) throw error;

      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast({
        title: "Erro ao iniciar pagamento",
        description: "Não foi possível processar seu pagamento. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const monthlyPrice = 29.90;
  const annualPrice = 14.99;
  const annualTotal = 179.90;
  // Desconto real do anual: 12 × R$ 29,90 = R$ 358,80 contra R$ 179,90 → 50%
  const savings = Math.round((1 - annualTotal / (monthlyPrice * 12)) * 100);
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const featureList = (
    <ul className="mt-4 space-y-2 border-t border-border pt-4 text-[13px] leading-snug">
      {premiumFeatures.map((feature) => (
        <li key={feature} className="flex items-start gap-2.5">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--deep))]" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  );

  /* card fechado: nome, preço em destaque, benefício principal, detalhe */
  const face = (o: {
    name: string;
    tag?: string;
    price: string;
    benefit: string;
    detail: string;
  }) => (
    <div className="flex h-full flex-col" style={sans}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">{o.name}</p>
        {o.tag && (
          <span className="whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
            {o.tag}
          </span>
        )}
      </div>
      <div className="mt-auto">
        <p className="text-[2.75rem] leading-none tabular-nums tracking-tight" style={serif}>
          {o.price}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">por mês</p>
      </div>
      <div className="mt-auto space-y-1">
        <p className="text-sm font-semibold">{o.benefit}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{o.detail}</p>
      </div>
      <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-muted-foreground/70">Toque para detalhes</p>
    </div>
  );

  /* card expandido: o mesmo topo, mais a lista */
  const details = (o: { name: string; price: string; benefit: string; detail: string }) => (
    <div style={sans}>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Premium {o.name.toLowerCase()}</p>
      <p className="mt-3 text-4xl leading-none tabular-nums tracking-tight" style={serif}>
        {o.price}
        <span className="ml-1.5 align-middle text-sm text-muted-foreground" style={sans}>/mês</span>
      </p>
      <p className="mt-3 text-sm font-semibold">{o.benefit}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{o.detail}</p>
      {featureList}
    </div>
  );

  const monthly = {
    name: "Mensal",
    price: brl(monthlyPrice),
    benefit: "Sem fidelidade",
    detail: "Pague mês a mês, sem compromisso.",
  };
  const annual = {
    name: "Anual",
    price: brl(annualPrice),
    benefit: "3 dias grátis pra testar",
    detail: `${brl(annualTotal)} por ano · ${savings}% a menos que o mensal`,
  };

  const planItems: CarouselItem[] = [
    {
      id: "monthly",
      label: `Premium mensal, ${brl(monthlyPrice)} por mês, sem fidelidade`,
      content: face(monthly),
      expanded: details(monthly),
    },
    {
      id: "annual",
      label: `Premium anual, ${brl(annualPrice)} por mês, ${brl(annualTotal)} por ano, 3 dias grátis, mais popular`,
      content: face({ ...annual, tag: "Mais popular" }),
      expanded: details(annual),
    },
  ];

  return (
    <div className="pricing-theme min-h-screen bg-background text-foreground">
      <DashboardHeader />

      <main className="mx-auto w-full max-w-3xl overflow-x-clip px-5 pb-28 pt-14 md:px-10 md:pt-20" style={sans}>
        <header className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[hsl(var(--deep))]">Premium</p>
          <h1 className="mt-4 text-[clamp(2.4rem,7vw,4.6rem)] leading-[1] tracking-[-0.02em]" style={serif}>
            Escolha seu plano
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Controle total das suas assinaturas. Troque de plano arrastando os cards.
          </p>
        </header>

        <div className="mt-10 md:mt-14">
          <Carousel
            items={planItems}
            value={plan}
            onChange={(id) => setPlan(id === "monthly" ? "monthly" : "annual")}
            label="Escolha do plano"
          />
        </div>

        <div className="mx-auto mt-8 flex max-w-sm flex-col items-center gap-3">
          <Button
            size="lg"
            className="h-12 w-full rounded-full text-[15px] font-semibold"
            onClick={handleSubscribe}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                {isAnnual ? "Assinar anual" : "Assinar mensal"}
                <ArrowRight className="ml-1 h-4 w-4" />
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {isAnnual
              ? `Plano anual: ${brl(annualTotal)} cobrados só depois dos 3 dias grátis.`
              : `Plano mensal: ${brl(monthlyPrice)} por mês. Cancele quando quiser.`}
          </p>
        </div>

        {isAnnual && (
          <section className="mt-16 rounded-3xl border border-border bg-card/70 p-7 md:p-10">
            <h2 className="text-[clamp(1.8rem,4.5vw,2.6rem)] leading-[1.05] tracking-[-0.02em]" style={serif}>
              3 dias grátis no plano anual
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Use todos os recursos Premium sem compromisso. Você só é cobrado depois do período de teste e pode cancelar quando quiser, sem taxa nem multa.
            </p>
            <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
              {[
                "Cartão pedido, mas não cobrado no teste",
                "Cancele quando quiser",
                "Acesso completo por 3 dias",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--deep))]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
};

export default Pricing;
