import { useState } from "react";
import { ArrowRight, Check, Loader2, Minus } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Carousel, type CarouselItem } from "@/components/reactbits/Carousel";
import LightRays from "@/components/reactbits/LightRays";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MONTHLY_PRICE_ID = "price_1SEa8gRx6z0kwL9Sc54pVBXG";
const ANNUAL_PRICE_ID = "price_1SEGLYRx6z0kwL9Seel9fua1";
const BASIC_MONTHLY_PRICE_ID = "price_1UnyyQRx6z0kwL9SZJnC7Y6p";
const BASIC_ANNUAL_PRICE_ID = "price_1UnyyRRx6z0kwL9SH1kmueK5";

/* dias de teste grátis no Premium anual */
const TRIAL_DAYS = 14;

/* same type as the landing: serif for titles and prices, Geist for text */
const serif = { fontFamily: "'Instrument Serif', Georgia, serif" } as const;
const sans = { fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" } as const;

type PlanId = "basic" | "premium";
type Billing = "monthly" | "annual";

/* Basic: PROPOSAL, no Stripe price yet. Without a priceId its
   button stays disabled until the price exists. */
const PRICES: Record<PlanId, { monthly: number; annualTotal: number }> = {
  basic: { monthly: 12.9, annualTotal: 99.9 },
  premium: { monthly: 29.9, annualTotal: 179.9 },
};

/* what each plan includes. true = included, false = not, text = value.
   Limite de assinaturas: conta grátis 5, Básico 15, Premium ilimitadas. */
const FREE_LIMIT = 5;
const BASIC_LIMIT = 15;
const FEATURES: { label: string; free: boolean | string; basic: boolean | string; premium: boolean | string }[] = [
  { label: "Subscriptions", free: `Up to ${FREE_LIMIT}`, basic: `Up to ${BASIC_LIMIT}`, premium: "Unlimited" },
  { label: "Calendário de vencimentos", free: true, basic: true, premium: true },
  { label: "Alertas antes de vencer", free: true, basic: true, premium: true },
  { label: "Cards and installments", free: false, basic: true, premium: true },
  { label: "Debts and loans", free: false, basic: true, premium: true },
  { label: "Ctrl AI", free: false, basic: false, premium: true },
  { label: "+Share e +Couple", free: false, basic: false, premium: true },
  { label: "Análise e gráficos", free: false, basic: false, premium: true },
  { label: "PDF and Excel reports", free: false, basic: false, premium: true },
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
      const trialDays = isPremium && isAnnual ? TRIAL_DAYS : 0;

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
        description: "We couldn't process your payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  /* monthly price shown, yearly total and the real yearly discount */
  const priceOf = (id: PlanId) => {
    const p = PRICES[id];
    const perMonth = isAnnual ? p.annualTotal / 12 : p.monthly;
    const savings = Math.round((1 - p.annualTotal / (p.monthly * 12)) * 100);
    return { perMonth, annualTotal: p.annualTotal, monthly: p.monthly, savings };
  };

  /* the card only picks: name, line, price and the main action; the rest is in the table */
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
            ? "Unlimited subscriptions, Ctrl AI, +Share, +Couple and reports."
            : `Up to ${BASIC_LIMIT} subscriptions and the essentials so you never miss a due date.`}
        </p>
        <div className="mt-auto">
          <p className="text-[3.4rem] leading-none tabular-nums tracking-tight" style={serif}>
            {brl(pr.perMonth)}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            per month{isAnnual ? ` · ${brl(pr.annualTotal)} billed yearly` : ""}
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
    label: `${id === "premium" ? "Premium" : "Basic"}, ${brl(priceOf(id).perMonth)} per month`,
    content: face(id),
  }));

  const cell = (v: boolean | string, on: boolean) =>
    typeof v === "string" ? (
      <span className={`text-xs font-medium ${on ? "text-foreground" : "text-muted-foreground"}`}>{v}</span>
    ) : v ? (
      <Check className="h-4 w-4 text-[hsl(var(--c-deep))]" aria-label="incluso" />
    ) : (
      <Minus className="h-4 w-4 text-muted-foreground/50" aria-label="not included" />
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
        {/* Monthly | Yearly: the highlight slides to the chosen option */}
        <div className="flex justify-center">
          <div
            role="radiogroup"
            aria-label="Billing"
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
                        up to {priceOf("premium").savings}% off
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid items-center gap-10 md:grid-cols-2 md:gap-8 lg:mt-14">
          {/* right: only the cards to choose from */}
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
                  ? `${brl(sel.annualTotal)} charged only after the ${TRIAL_DAYS} free days. Cancel before then and pay nothing.`
                  : isAnnual
                    ? `${brl(sel.annualTotal)} por ano, sem fidelidade. Cancele quando quiser.`
                    : `${brl(sel.monthly)} per month, no contract. Cancel anytime.`}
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
