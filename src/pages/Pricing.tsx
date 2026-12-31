import { useState } from "react";
import { ArrowRight, Check, Loader2, Minus } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Carousel, type CarouselItem } from "@/components/reactbits/Carousel";
import LightRays from "@/components/reactbits/LightRays";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MONTHLY_PRICE_ID = "price_1SEa8gRx6z0kwL9Sc54pVBXG";
const ANNUAL_PRICE_ID = "price_1UpD4HRx6z0kwL9SeqXFYPeK";
const BASIC_MONTHLY_PRICE_ID = "price_1UnyyQRx6z0kwL9SZJnC7Y6p";
const BASIC_ANNUAL_PRICE_ID = "price_1UnyyRRx6z0kwL9SH1kmueK5";

/* dias de teste grátis no Premium anual. Só o texto: quem aplica é o servidor (_shared/checkoutPlans.ts) */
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

/* o que entra em cada plano. true = incluso, false = não, texto = valor.
   Limite de assinaturas: conta grátis 5, Básico 15, Premium ilimitadas. */
const FREE_LIMIT = 5;
const BASIC_LIMIT = 15;
const FEATURES: { label: string; free: boolean | string; basic: boolean | string; premium: boolean | string }[] = [
  { label: "Assinaturas", free: `Até ${FREE_LIMIT}`, basic: `Até ${BASIC_LIMIT}`, premium: "Ilimitadas" },
  { label: "Calendário de vencimentos", free: true, basic: true, premium: true },
  { label: "Alertas antes de vencer", free: true, basic: true, premium: true },
  { label: "Cartões e parcelas", free: true, basic: true, premium: true },
  { label: "Dívidas e empréstimos", free: true, basic: true, premium: true },
  { label: "Perguntas à Ctrl AI, por semana", free: "5", basic: "40", premium: "200" },
  { label: "Análise e gráficos", free: false, basic: true, premium: true },
  { label: "Criar divisões no +Share", free: false, basic: "1", premium: "Ilimitadas" },
  { label: "Criar o +Couple", free: false, basic: false, premium: true },
  { label: "Relatórios em PDF e Excel", free: false, basic: false, premium: true },
  { label: "Backup automático", free: false, basic: false, premium: true },
  { label: "Suporte prioritário", free: false, basic: false, premium: true },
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
      const priceId = isPremium
        ? (isAnnual ? ANNUAL_PRICE_ID : MONTHLY_PRICE_ID)
        : (isAnnual ? BASIC_ANNUAL_PRICE_ID : BASIC_MONTHLY_PRICE_ID);

      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { priceId }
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

  /* o card só escolhe: nome, frase, preço e o principal; o resto está na tabela */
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
          {premium
            ? "Tudo do Básico, com assinaturas e divisões ilimitadas, +Couple e relatórios."
            : `Até ${BASIC_LIMIT} assinaturas, análise com gráficos, 1 divisão no +Share e mais perguntas à Ctrl AI.`}
        </p>
        <div className="mt-auto">
          <p className="text-[3.4rem] leading-none tabular-nums tracking-tight" style={serif}>
            {brl(pr.perMonth)}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            por mês{isAnnual ? ` · ${brl(pr.annualTotal)} por ano` : ""}
          </p>
        </div>
        <p className={`mt-auto text-sm font-semibold ${premium && isAnnual ? "text-[hsl(var(--c-deep))]" : ""}`}>
          {premium && isAnnual
            ? `${TRIAL_DAYS} dias grátis pra testar`
            : isAnnual
              ? `${pr.savings}% a menos que no mensal`
              : "Sem fidelidade"}
        </p>
      </div>
    );
  };

  const planItems: CarouselItem[] = (["basic", "premium"] as PlanId[]).map((id) => ({
    id,
    label: `${id === "premium" ? "Premium" : "Básico"}, ${brl(priceOf(id).perMonth)} por mês`,
    content: face(id),
  }));

  const cell = (v: boolean | string, on: boolean) =>
    typeof v === "string" ? (
      <span className={`text-xs font-medium ${on ? "text-foreground" : "text-muted-foreground"}`}>{v}</span>
    ) : v ? (
      <Check className="h-4 w-4 text-[hsl(var(--c-deep))]" aria-label="incluso" />
    ) : (
      <Minus className="h-4 w-4 text-muted-foreground/50" aria-label="não incluso" />
    );

  const sel = priceOf(plan);
  const planName = isPremium ? "Premium" : "Básico";

  return (
    <div className="pricing-theme relative min-h-screen overflow-x-clip bg-background text-foreground">
      {/* fundo: raios de luz MINT vindos do topo, atrás de tudo */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <LightRays
          raysOrigin="top-center"
          raysColor="#1FD18A"
          raysSpeed={0.8}
          lightSpread={0.6}
          rayLength={2.2}
          glow={0.45}
          haze={0.3}
          atmosphere={0.2}
          intensity={0.7}
          followMouse
          mouseInfluence={0.08}
          clickPulse={false}
        />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-6xl overflow-x-clip px-5 pb-24 pt-12 md:px-10 md:pt-16" style={sans}>
        {/* Mensal | Anual: o destaque desliza até a opção escolhida */}
        <div className="flex justify-center">
          <div
            role="radiogroup"
            aria-label="Cobrança"
            className="inline-flex items-center gap-1 rounded-full bg-card p-1"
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
                  className={`relative rounded-full px-6 py-2.5 text-sm font-medium transition-colors duration-300 ${
                    on ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="billing-thumb"
                      className="absolute inset-0 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.9 }}
                    />
                  )}
                  <span className="relative">
                    {b === "monthly" ? "Mensal" : "Anual"}
                    {b === "annual" && (
                      <span className={`ml-2 text-xs ${on ? "opacity-80" : "text-[hsl(var(--c-deep))]"}`}>
                        até {priceOf("premium").savings}% off
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid items-center gap-10 md:grid-cols-2 md:gap-8 lg:mt-14">
          {/* direita: só os cards para escolher */}
          <div className="md:order-2">
            <Carousel
              items={planItems}
              value={plan}
              onChange={(id) => setPlan(id === "basic" ? "basic" : "premium")}
              label="Escolha do plano"
              cardWidth={276}
              cardHeight={380}
            />
            <div className="mx-auto mt-6 flex max-w-sm flex-col items-center gap-3">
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
                    Assinar {planName} {isAnnual ? "anual" : "mensal"}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {isAnnual && isPremium
                  ? `${brl(sel.annualTotal)} cobrados só depois dos ${TRIAL_DAYS} dias grátis. Cancele antes e não paga nada.`
                  : isAnnual
                    ? `${brl(sel.annualTotal)} por ano, sem fidelidade. Cancele quando quiser.`
                    : `${brl(sel.monthly)} por mês, sem fidelidade. Cancele quando quiser.`}
              </p>
            </div>
          </div>

          {/* esquerda: o que entra em cada plano */}
          <section className="rounded-3xl bg-card p-6 md:order-1 md:p-8">
            <h2 className="text-[1.75rem] leading-tight tracking-[-0.01em]" style={serif}>O que entra em cada plano</h2>
            <div className="mt-6 grid grid-cols-[1fr_repeat(3,4.25rem)] items-center gap-y-2.5 text-sm sm:grid-cols-[1fr_repeat(3,5.25rem)]">
              <span />
              {(["free", "basic", "premium"] as const).map((id) => (
                <span
                  key={id}
                  className={`text-center text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                    plan === id ? "text-[hsl(var(--c-deep))]" : "text-muted-foreground"
                  }`}
                >
                  {id === "premium" ? "Premium" : id === "basic" ? "Básico" : "Grátis"}
                </span>
              ))}
              {FEATURES.map((f) => (
                <div key={f.label} className="contents">
                  <span className="border-t border-border/60 pt-2.5 leading-snug">{f.label}</span>
                  <span className="flex justify-center border-t border-border/60 pt-2.5">{cell(f.free, false)}</span>
                  <span className="flex justify-center border-t border-border/60 pt-2.5">{cell(f.basic, plan === "basic")}</span>
                  <span className="flex justify-center border-t border-border/60 pt-2.5">{cell(f.premium, plan === "premium")}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Pricing;
