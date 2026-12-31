import { useState, useMemo, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Gift, ChevronLeft, ChevronRight, Check, Sparkles, CreditCard, FlaskConical, Ban } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { DateInput } from "@/components/hero/DateInput";
import { BrandNameInput, WebsiteInput } from "@/components/hero/GhostInput";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { cleanDomain } from "@/lib/brandCatalog";
import { SubscriptionCardField } from "@/components/cards/CardPicker";
import { fromSubscription, offerToCouple } from "@/lib/coupleOffer";
import { monthOf } from "@/lib/cardMonth";

interface AddSubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  /** Valores iniciais (ex.: vindos de uma compra online registrada). */
  initial?: { name: string; value: number; frequency: "monthly" | "annual"; website?: string };
}

const getRenewalLabel = (frequency: string, date: string): string => {
  if (!date || !frequency) return "";
  const renewalDate = new Date(date + 'T00:00:00');
  const day = renewalDate.getDate();
  const dayOfWeek = renewalDate.toLocaleDateString('pt-BR', { weekday: 'long' });
  switch (frequency) {
    case "daily": return "Todo dia";
    case "weekly": return `Toda ${dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1)}`;
    case "monthly": return `Todo dia ${day}`;
    case "quarterly": return `Todo dia ${day} (a cada 3 meses)`;
    case "annual": {
      const month = renewalDate.toLocaleDateString('pt-BR', { month: 'long' });
      return `Todo dia ${day} de ${month}`;
    }
    default: return "";
  }
};

const STEPS = [
  { id: 1, title: "+Essential", icon: Sparkles, desc: "Nome e valor" },
  { id: 2, title: "Cobrança", icon: CreditCard, desc: "Forma e ciclo" },
  { id: 3, title: "Uso", icon: FlaskConical, desc: "Teste e próximas cobranças" },
  { id: 4, title: "Revisão", icon: Check, desc: "Confirmar" },
];

export const AddSubscriptionDialog = ({ open, onOpenChange, onSuccess, initial }: AddSubscriptionDialogProps) => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  // form state
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [value, setValue] = useState("");
  const [frequency, setFrequency] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [cardId, setCardId] = useState<string | null>(null);
  const [renewalDate, setRenewalDate] = useState("");
  // Como a pessoa está usando: assinante normal, teste grátis ou pagou só para testar.
  const [usage, setUsage] = useState<Usage | null>(null);
  const [trialEndDate, setTrialEndDate] = useState("");
  const [cancelAfterTrial, setCancelAfterTrial] = useState(false);
  const [sameValue, setSameValue] = useState<boolean | null>(null);
  const [nextValue, setNextValue] = useState("");

  useEffect(() => {
    if (!open || !initial) return;
    setName(initial.name); setValue(String(initial.value)); setFrequency(initial.frequency); setWebsite(initial.website ?? "");
  }, [open, initial]);
  const hasTrial = usage === "trial";
  const planToCancel = usage === "paid_test" || (usage === "trial" && cancelAfterTrial);

  const reset = () => {
    setStep(1); setName(""); setWebsite(""); setValue(""); setFrequency(""); setPaymentMethod(""); setCardId(null);
    setRenewalDate(""); setUsage(null); setTrialEndDate(""); setCancelAfterTrial(false); setSameValue(null); setNextValue("");
  };

  const handleClose = (o: boolean) => {
    if (!o) reset();
    onOpenChange(o);
  };

  const { data: userSubscription } = useQuery({
    queryKey: ['user-subscription', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase.from('user_subscriptions').select('*').eq('user_id', user.id).single();
      return data;
    },
    enabled: !!user
  });

  const { data: subscriptionCount } = useQuery({
    queryKey: ['subscription-count', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count } = await supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_active', true);
      return count || 0;
    },
    enabled: !!user
  });

  const renewalLabel = useMemo(() => getRenewalLabel(frequency, renewalDate), [frequency, renewalDate]);

  const trialDaysLeft = useMemo(() => {
    if (!trialEndDate) return 0;
    const diff = new Date(trialEndDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [trialEndDate]);

  const canAdvance = () => {
    if (step === 1) return name.trim().length > 0 && parseFloat(value) > 0;
    if (step === 2) return frequency && paymentMethod && renewalDate;
    if (step === 3) {
      if (!usage || (hasTrial && !trialEndDate)) return false;
      if (planToCancel) return true;
      return sameValue === true || (sameValue === false && parseFloat(nextValue) > 0);
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!user) return;
    const cap = userSubscription?.plan === 'free' ? 2 : userSubscription?.plan === 'basic' ? 10 : null;
    if (cap && (subscriptionCount || 0) >= cap) {
      toast({ title: "Limite atingido", description: `O plano ${cap === 2 ? "gratuito" : "+Essential"} permite até ${cap} assinaturas. Faça upgrade para o +Premium.`, variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const id = crypto.randomUUID();
      const { error } = await supabase.from("subscriptions").insert({
        id,
        user_id: user.id,
        name,
        website: cleanDomain(website),
        value: parseFloat(value),
        frequency,
        payment_method: paymentMethod,
        ...(cardId ? { card_id: cardId } : {}),
        renewal_date: renewalDate,
        trial_end_date: hasTrial && trialEndDate ? new Date(trialEndDate).toISOString() : null,
        plan_to_cancel: planToCancel,
        next_value: !planToCancel && sameValue === false && parseFloat(nextValue) > 0 ? parseFloat(nextValue) : null,
      });
      if (error) throw error;
      toast({ title: hasTrial ? "Assinatura em teste adicionada!" : "Assinatura adicionada!", description: `${name} foi cadastrada com sucesso.` });
      onSuccess();
      handleClose(false);
      if (!planToCancel) offerToCouple(fromSubscription({ id, name, value: parseFloat(value), frequency, renewal_date: renewalDate, website: cleanDomain(website) }, monthOf(new Date())));
    } catch (error: any) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const next = () => step < 4 ? setStep(step + 1) : handleSubmit();
  const back = () => step > 1 && setStep(step - 1);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
        {/* Stepper */}
        <div className="px-6 pt-6 pb-2">
          <DialogHeader className="mb-4">
            <DialogTitle>Nova Assinatura</DialogTitle>
            <DialogDescription>Etapa {step} de {STEPS.length} · {STEPS[step - 1].desc}</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 mb-2">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const active = step === s.id;
              const done = step > s.id;
              return (
                <div key={s.id} className="flex items-center flex-1">
                  <div className={cn(
                    "flex items-center justify-center h-8 w-8 rounded-full border-2 transition-all shrink-0",
                    active && "border-primary bg-primary text-primary-foreground scale-110",
                    done && "border-primary bg-primary text-primary-foreground",
                    !active && !done && "border-muted bg-muted/30 text-muted-foreground"
                  )}>
                    {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={cn("h-0.5 flex-1 mx-1 transition-colors", done ? "bg-primary" : "bg-muted")} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step content */}
        <div className="px-6 pb-6 min-h-[280px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {step === 1 && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome da assinatura</Label>
                    <div className="flex items-center gap-3">
                      <SubscriptionLogo name={name || " "} website={website} size={44} />
                      <div className="flex-1">
                        <BrandNameInput id="name" autoFocus placeholder="Ex: Netflix, Spotify, Academia..." value={name} onChange={setName} />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="website">Site <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                    <WebsiteInput id="website" brandName={name} placeholder="ex.: elevenlabs.io" value={website} onChange={setWebsite} />
                    <p className="text-xs text-muted-foreground">Se a logo não aparecer, cole o site do serviço.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="value">Valor (R$)</Label>
                    <Input id="value" type="number" step="0.01" min="0.01" placeholder="29,90" value={value} onChange={(e) => setValue(e.target.value)} />
                    <p className="text-xs text-muted-foreground">Quanto será cobrado a cada ciclo.</p>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="space-y-2">
                    <Label>Frequência</Label>
                    <Select value={frequency} onValueChange={setFrequency}>
                      <SelectTrigger><SelectValue placeholder="Com que frequência você paga?" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Mensal</SelectItem>
                        <SelectItem value="annual">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Forma de pagamento</Label>
                    <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="credit">Cartão de Crédito</SelectItem>
                        <SelectItem value="debit">Cartão de Débito</SelectItem>
                        <SelectItem value="pix">PIX</SelectItem>
                        <SelectItem value="boleto">Boleto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <SubscriptionCardField method={paymentMethod} cardId={cardId} onChange={setCardId} />
                  <div className="space-y-2">
                    <Label htmlFor="renewal" className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />Data de renovação</Label>
                    <DateInput id="renewal" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)} />
                    {renewalLabel && (
                      <div className="flex items-center gap-2 text-sm text-primary font-medium bg-primary/10 rounded-md px-3 py-2">
                        <CalendarDays className="h-4 w-4" />{renewalLabel}
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label>Como você está usando?</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {USAGE_OPTIONS.map((o) => {
                        const Icon = o.icon;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => { setUsage(o.id); if (o.id !== "trial") { setTrialEndDate(""); setCancelAfterTrial(false); } }}
                            className={cn(
                              "p-3 rounded-xl border-2 transition-all text-left hover:border-primary/50",
                              usage === o.id ? "border-primary bg-primary/5" : "border-border"
                            )}
                          >
                            <Icon className={cn("h-5 w-5 mb-2", usage === o.id ? "text-primary" : "text-muted-foreground")} />
                            <div className="text-sm font-medium leading-tight">{o.title}</div>
                            <div className="mt-0.5 text-xs text-muted-foreground leading-tight">{o.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <AnimatePresence>
                    {hasTrial && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 space-y-3">
                          <Label htmlFor="trial-end">Quando termina o período de teste?</Label>
                          <DateInput
                            id="trial-end"
                            value={trialEndDate}
                            onChange={(e) => setTrialEndDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                          />
                          {trialDaysLeft > 0 && (
                            <div className="flex items-center gap-2 text-sm text-primary font-medium">
                              <FlaskConical className="h-4 w-4" />
                              Faltam {trialDaysLeft} {trialDaysLeft === 1 ? "dia" : "dias"} de teste
                            </div>
                          )}
                          <label className="flex items-center justify-between gap-3 pt-1 text-sm">
                            <span>Quero cancelar antes de começar a pagar</span>
                            <Switch checked={cancelAfterTrial} onCheckedChange={setCancelAfterTrial} />
                          </label>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {usage && planToCancel && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-warning/10">
                      <Ban className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                      <p className="text-xs text-warning">
                        Vamos te lembrar de cancelar antes da {hasTrial ? "primeira cobrança" : "próxima cobrança"}.
                      </p>
                    </div>
                  )}

                  {usage && !planToCancel && (
                    <div className="space-y-2">
                      <Label>As próximas cobranças são do mesmo valor?</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => { setSameValue(true); setNextValue(""); }}
                          className={cn("p-3 rounded-xl border-2 text-left text-sm font-medium transition-all hover:border-primary/50", sameValue === true ? "border-primary bg-primary/5" : "border-border")}>
                          Sim, {parseFloat(value) > 0 ? brl(parseFloat(value)) : "o mesmo"}
                        </button>
                        <button type="button" onClick={() => setSameValue(false)}
                          className={cn("p-3 rounded-xl border-2 text-left text-sm font-medium transition-all hover:border-primary/50", sameValue === false ? "border-primary bg-primary/5" : "border-border")}>
                          Não, o valor muda
                          <span className="block text-xs font-normal text-muted-foreground">Promoção ou desconto</span>
                        </button>
                      </div>
                      {sameValue === false && (
                        <div className="space-y-2 pt-1">
                          <Label htmlFor="next-value">Valor a partir da próxima cobrança (R$)</Label>
                          <Input id="next-value" type="number" step="0.01" min="0.01" placeholder="Ex.: 39,90" value={nextValue} onChange={(e) => setNextValue(e.target.value)} />
                          <p className="text-xs text-muted-foreground">Vamos avisar antes da cobrança no valor novo, para você decidir se continua.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <h3 className="font-semibold">Confira antes de adicionar</h3>
                  <div className="rounded-xl bg-secondary/60 divide-y divide-background/40">
                    <Row label="Nome" value={name} />
                    {cleanDomain(website) && <Row label="Site" value={cleanDomain(website)!} />}
                    <Row label="Valor" value={`${(parseFloat(value || "0")).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`} />
                    <Row label="Frequência" value={frequencyLabel(frequency)} />
                    <Row label="Pagamento" value={paymentLabel(paymentMethod)} />
                    <Row label="Renovação" value={renewalLabel || renewalDate} />
                    <Row
                      label="Período de teste"
                      value={hasTrial && trialEndDate
                        ? `Termina em ${new Date(trialEndDate).toLocaleDateString('pt-BR')} (${trialDaysLeft}d)`
                        : usage === "paid_test" ? "Paguei para testar" : "Não"}
                      highlight={!!hasTrial || usage === "paid_test"}
                    />
                    {planToCancel && <Row label="Depois" value="Vou cancelar" highlight />}
                    {!planToCancel && sameValue === false && parseFloat(nextValue) > 0 && (
                      <Row label="Próximas cobranças" value={brl(parseFloat(nextValue))} highlight />
                    )}
                  </div>
                  {hasTrial && (
                    <div className="flex items-start gap-2 p-3 rounded-md bg-warning/10">
                      <FlaskConical className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                      <p className="text-xs text-warning dark:text-warning">
                        Esta assinatura ficará marcada como <strong>Em teste</strong> no dashboard até {new Date(trialEndDate).toLocaleDateString('pt-BR')}.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t bg-muted/30">
          <Button type="button" variant="ghost" onClick={back} disabled={step === 1 || isLoading}>
            <ChevronLeft className="h-4 w-4 mr-1" />Voltar
          </Button>
          <Button type="button" variant="gradient" onClick={next} disabled={!canAdvance() || isLoading}>
            {isLoading ? "Salvando..." : step === 4 ? (<>Adicionar <Check className="h-4 w-4 ml-1" /></>) : (<>Próximo <ChevronRight className="h-4 w-4 ml-1" /></>)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Row = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={cn("font-medium text-right", highlight && "text-primary")}>{value || "—"}</span>
  </div>
);

type Usage = "regular" | "trial" | "paid_test";
const USAGE_OPTIONS: { id: Usage; title: string; desc: string; icon: typeof Gift }[] = [
  { id: "regular", title: "Já assino", desc: "Pago normalmente", icon: Check },
  { id: "trial", title: "Teste grátis", desc: "Ainda não paguei", icon: Gift },
  { id: "paid_test", title: "Paguei para testar", desc: "Não vou continuar", icon: Ban },
];
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const frequencyLabel = (f: string) => ({ daily: "Diária", weekly: "Semanal", monthly: "Mensal", quarterly: "Trimestral", annual: "Anual" }[f] || f);
const paymentLabel = (p: string) => ({ credit: "Cartão de Crédito", debit: "Cartão de Débito", pix: "PIX", boleto: "Boleto" }[p] || p);
