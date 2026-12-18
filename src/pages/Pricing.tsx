import { useState } from "react";
import { ArrowRight, Check, Loader2, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, type CarouselItem } from "@/components/reactbits/Carousel";
import { DashboardHeader } from "@/components/DashboardHeader";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MONTHLY_PRICE_ID = "price_1SEa8gRx6z0kwL9Sc54pVBXG";
const ANNUAL_PRICE_ID = "price_1SEGLYRx6z0kwL9Seel9fua1";

/* dias de teste grátis no Premium anual */
const TRIAL_DAYS = 14;

/* mesma tipografia da landing: serifa nos títulos e preços, Geist no texto */
const serif = { fontFamily: "'Instrument Serif', Georgia, serif" } as const;
const sans = { fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" } as const;

type PlanId = "basic" | "premium";
type Billing = "monthly" | "annual";

/* Básico: PROPOSTA, ainda sem preço no Stripe. Sem priceId, o
   botão dele fica desligado até o preço existir. */
const PRICES: Record<PlanId, { monthly: number; annualTotal: number }> = {
  basic: { monthly: 12.9, annualTotal: 99.9 },
  premium: { monthly: 29.9, annualTotal: 179.9 },
};

/* o que entra em cada plano; Premium = tudo do Básico e mais */
const FEATURES: { label: string; basic: boolean }[] = [
  { label: "Assinaturas ilimitadas", basic: true },
  { label: "Cartões e parcelas", basic: true },
  { label: "Calendário de vencimentos", basic: true },
  { label: "Alertas antes de vencer", basic: true },
  { label: "Dívidas e empréstimos", basic: true },
  { label: "Ctrl AI", basic: false },
  { label: "+Share e +Couple", basic: false },
  { label: "Análise e gráficos", basic: false },
  { label: "Relatórios em PDF e Excel", basic: false },
  { label: "Backup automático", basic: false },
  { label: "Suporte prioritário", basic: false },
];

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const Pricing = () => {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<PlanId>("premium");
  const [billing, setBilling] = useState<Billing>("annual");
  const isAnnual = billing === "annual";
  const isPremium = plan === "premium";
  const { toast } = useToast();

  const handleSubscribe = async () => {
    try {
      setLoading(true);
      const priceId = isAnnual ? ANNUAL_PRICE_ID : MONTHLY_PRICE_ID;
      const trialDays = isAnnual ? TRIAL_DAYS : 0;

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

  /* preço por mês exibido, total do ano e desconto real do anual */
  const priceOf = (id: PlanId) => {
    const p = PRICES[id];
    const perMonth = isAnnual ? p.annualTotal / 12 : p.monthly;
    const savings = Math.round((1 - p.annualTotal / (p.monthly * 12)) * 100);
    return { perMonth, annualTotal: p.annualTotal, monthly: p.monthly, savings };
  };

  const included = (id: PlanId) => FEATURES.filter((f) => id === "premium" || f.basic);

  const face = (id: PlanId) => {
    const pr = priceOf(id);
    const premium = id === "premium";
    return (
      <div className="flex h-full flex-col" style={sans}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {premium ? "Premium" : "Básico"}
          </p>
          {premium && (
            <span className="whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
              Mais popular
            </span>
          )}
        </div>
        <p className="mt-3 text-[15px] leading-snug text-muted-foreground">
          {premium ? "Tudo do Básico, mais IA, +Share, +Couple e relatórios." : "O essencial para não perder nenhum vencimento."}
        </p>
        <div className="mt-auto">
          <p className="text-[3.4rem] leading-none tabular-nums tracking-tight" style={serif}>
            {brl(pr.perMonth)}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            por mês{isAnnual ? ` · ${brl(pr.annualTotal)} por ano` : ""}
          </p>
        </div>
        <div className="mt-auto space-y-1">
          {premium && isAnnual ? (
            <p className="text-sm font-semibold text-[hsl(var(--deep))]">{TRIAL_DAYS} dias grátis pra testar</p>
          ) : (
            <p className="text-sm font-semibold">{isAnnual ? `${pr.savings}% a menos que no mensal` : "Sem fidelidade"}</p>
          )}
          <p className="text-xs text-muted-foreground">{included(id).length} recursos incluídos</p>
        </div>
        <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground/70">Toque para ver tudo</p>
      </div>
    );
  };

  const details = (id: PlanId) => {
    const pr = priceOf(id);
    return (
      <div style={sans}>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {id === "premium" ? "Premium" : "Básico"} {isAnnual ? "anual" : "mensal"}
        </p>
        <p className="mt-3 text-4xl leading-none tabular-nums tracking-tight" style={serif}>
          {brl(pr.perMonth)}
          <span className="ml-1.5 align-middle text-sm text-muted-foreground" style={sans}>/mês</span>
        </p>
        <ul className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm leading-snug">
          {included(id).map((f) => (
            <li key={f.label} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--deep))]" />
              <span>{f.label}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  const planItems: CarouselItem[] = (["basic", "premium"] as PlanId[]).map((id) => ({
    id,
    label: `${id === "premium" ? "Premium" : "Básico"}, ${brl(priceOf(id).perMonth)} por mês`,
    content: face(id),
    expanded: details(id),
  }));

  const sel = priceOf(plan);
  const planName = isPremium ? "Premium" : "Básico";

  return (
    <div className="pricing-theme min-h-screen bg-background text-foreground">
      <DashboardHeader />

      <main className="mx-auto w-full max-w-[1320px] overflow-x-clip px-5 pb-28 pt-14 md:px-10 md:pt-20" style={sans}>
        <header className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[hsl(var(--deep))]">Planos</p>
          <h1 className="mt-4 text-[clamp(2.4rem,7vw,4.6rem)] leading-[1] tracking-[-0.02em]" style={serif}>
            Escolha seu plano
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Dois planos, cobrança por mês ou por ano. Arraste os cards para trocar.
          </p>

          {/* Mensal | Anual */}
          <div
            role="radiogroup"
            aria-label="Cobrança"
            className="mx-auto mt-8 inline-flex items-center gap-1 rounded-full border border-border bg-card p-1"
          >
            {(["monthly", "annual"] as Billing[]).map((b) => {
              const on = billing === b;
              return (
                <button
                  key={b}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setBilling(b)}
                  className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                    on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {b === "monthly" ? "Mensal" : "Anual"}
                  {b === "annual" && (
                    <span className={`ml-2 text-xs ${on ? "opacity-80" : "text-[hsl(var(--deep))]"}`}>
                      até {priceOf("premium").savings}% off
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <div className="mt-10 grid items-center gap-6 md:grid-cols-2 lg:mt-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,480px)_minmax(0,1fr)] xl:gap-8">
          {/* cardão: Básico e Premium */}
          <div className="md:col-span-2 xl:order-2 xl:col-span-1">
            <Carousel
              items={planItems}
              value={plan}
              onChange={(id) => setPlan(id === "basic" ? "basic" : "premium")}
              label="Escolha do plano"
              cardWidth={276}
              cardHeight={392}
              expandedWidth={320}
              expandedHeight={500}
            />
            <div className="mx-auto mt-6 flex max-w-sm flex-col items-center gap-3">
              <Button
                size="lg"
                className="h-12 w-full rounded-full text-[15px] font-semibold"
                onClick={handleSubscribe}
                disabled={loading || !isPremium}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    Assinar {planName} {isAnnual ? "anual" : "mensal"}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {!isPremium
                  ? "O Básico ainda não está aberto para assinatura."
                  : isAnnual
                    ? `${brl(sel.annualTotal)} cobrados só depois dos ${TRIAL_DAYS} dias grátis.`
                    : `${brl(sel.monthly)} por mês. Cancele quando quiser.`}
              </p>
            </div>
          </div>

          {/* esquerda: o que entra em cada plano */}
          <section className="h-full rounded-3xl border border-border bg-card p-6 xl:h-auto xl:order-1">
            <h2 className="text-2xl leading-tight tracking-[-0.01em]" style={serif}>O que entra em cada plano</h2>
            <div className="mt-5 grid grid-cols-[1fr_auto_auto] items-center gap-x-5 gap-y-2 text-[13.5px]">
              <span />
              <span className={`text-xs font-medium ${!isPremium ? "text-[hsl(var(--deep))]" : "text-muted-foreground"}`}>Básico</span>
              <span className={`text-xs font-medium ${isPremium ? "text-[hsl(var(--deep))]" : "text-muted-foreground"}`}>Premium</span>
              {FEATURES.map((f) => (
                <div key={f.label} className="contents">
                  <span className="leading-snug">{f.label}</span>
                  <span className="flex justify-center">
                    {f.basic ? (
                      <Check className="h-4 w-4 text-[hsl(var(--deep))]" aria-label="incluso" />
                    ) : (
                      <Minus className="h-4 w-4 text-muted-foreground/50" aria-label="não incluso" />
                    )}
                  </span>
                  <span className="flex justify-center">
                    <Check className="h-4 w-4 text-[hsl(var(--deep))]" aria-label="incluso" />
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* direita: como funciona a cobrança do que está selecionado */}
          <section className="h-full rounded-3xl border border-border bg-card p-6 xl:h-auto xl:order-3">
            <h2 className="text-2xl leading-tight tracking-[-0.01em]" style={serif}>Como funciona a cobrança</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {planName} {isAnnual ? "anual" : "mensal"}
            </p>
            <ul className="mt-5 space-y-3.5 text-sm leading-relaxed">
              {(isPremium && isAnnual
                ? [
                    `${TRIAL_DAYS} dias grátis com tudo liberado.`,
                    `Depois do teste, ${brl(sel.annualTotal)} por ano (${brl(sel.annualTotal / 12)} por mês).`,
                    "Cancele antes do fim do teste e não paga nada.",
                    "O cartão é pedido no início, mas só é cobrado depois do teste.",
                  ]
                : isAnnual
                  ? [
                      `${brl(sel.annualTotal)} por ano, ${sel.savings}% a menos que pagar mês a mês.`,
                      "Cobrança única no início de cada ano.",
                      "Cancele quando quiser, sem multa.",
                    ]
                  : [
                      `${brl(sel.monthly)} por mês, sem fidelidade.`,
                      "Cobrança todo mês no mesmo dia.",
                      "Cancele quando quiser, sem multa.",
                    ]
              ).map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--deep))]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Pricing;
