import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Banknote, Check, CreditCard, FileText, HandCoins, Heart, Landmark, LayoutGrid, Loader2, Minus, Plus, Receipt, Repeat, User, Users, X, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/Logo";
import { BrandBadge } from "@/components/story/brands";
import { resendConfirmation } from "@/components/auth/resendConfirmation";
import { CORAL, DEEP, INK, MINT, PAPER, brl, sans, serif } from "@/components/story/chapters";
import { Field, PasswordInput, PrimaryButton, TextInput, safeRedirect } from "@/components/auth/AuthShell";
import { AmountInput } from "@/components/ui/amount-input";
import { StrengthHint } from "@/components/auth/ResetPasswordDialog";
import { passwordStrength } from "@/components/auth/password";
import { SocialButtons } from "@/components/auth/SocialButtons";
import {
  AVG_MONTH, AVG_SOURCE, CATALOG, SHAREABLE, FREE_LIMIT, NON_DIGITAL, PAY_SOURCE, PAY_SPLIT, PENDING_KEY, UNUSED_PCT, nextDate,
  INCOME, incomeMid,
  type Focus, type Income, type Invest, type OnboardingAnswers, type Payment, type PickedSub, type Sharing,
} from "@/components/onboarding/data";
import { BudgetBars, Coach, Moment, MonthStrip, PaySplit, People, ReminderLine, SavingsGrow, SplitBars, VersusBars } from "@/components/onboarding/Coach";

const STEPS = ["intro", "focus", "subs", "adjust", "payment", "income", "incomeR", "invest", "investR", "sharing", "sharingR", "remind", "result", "account"] as const;
type Step = (typeof STEPS)[number];

const today = new Date().getDate();
const STATE_KEY = "maisctrl_onboarding_state";

/** "Começar grátis": perguntas uma por tela e, no fim, a conta já nasce com o painel montado. */
const Onboarding = () => {
  const { signUp, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const fromInvite = !!params.get("redirect");

  // as respostas sobrevivem a um recarregar da página
  const saved = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY) || "null") as { i: number; a: OnboardingAnswers } | null; } catch { return null; }
  }, []);
  const [i, setI] = useState(fromInvite ? STEPS.indexOf("account") : saved?.i ?? 0);
  const [dir, setDir] = useState(1);
  const [a, setA] = useState<OnboardingAnswers>(saved?.a ?? { focus: null, subs: [], payment: null, sharing: null, remindDays: null });
  const step: Step = STEPS[i];

  useEffect(() => {
    if (!fromInvite) sessionStorage.setItem(STATE_KEY, JSON.stringify({ i, a }));
  }, [i, a, fromInvite]);

  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
  }, [user, navigate, redirect]);

  const go = (d: number) => {
    setDir(d);
    setI((v) => Math.max(0, Math.min(STEPS.length - 1, v + d)));
    window.scrollTo({ top: 0 });
  };
  // pula o ajuste de valores quando a pessoa não marcou nenhuma assinatura
  const next = () => go(step === "subs" && a.subs.length === 0 ? 2 : 1);
  const back = () => go(step === "payment" && a.subs.length === 0 ? -2 : -1);

  const canGo: Record<Step, boolean> = {
    intro: true,
    focus: !!a.focus,
    subs: true,
    adjust: a.subs.every((s) => s.value > 0),
    payment: !!a.payment,
    income: !!a.income,
    incomeR: true,
    invest: !!a.invest,
    investR: true,
    sharing: !!a.sharing,
    sharingR: true,
    remind: !!a.remindDays,
    result: true,
    account: false,
  };

  // Enter avança
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || step === "account" || !canGo[step]) return;
      // botão focado já dispara o próprio clique no Enter; campo de texto também não avança
      if ((e.target as HTMLElement)?.closest("button, a, input, textarea")) return;
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const progress = i / (STEPS.length - 1);

  return (
    <div className="flex min-h-svh flex-col" style={{ background: INK, color: PAPER, ...sans }}>
      {/* topo: voltar, progresso, sair */}
      <header className="sticky top-0 z-20 px-4 pt-4 sm:px-8 sm:pt-6" style={{ background: INK }}>
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          {i > 0 && !(fromInvite && step === "account") ? (
            <button onClick={back} aria-label="Voltar" className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>
          ) : (
            <Link to="/" aria-label="+Ctrl" className="grid h-10 w-10 place-items-center"><LogoMark className="h-7 w-7" /></Link>
          )}
          <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.08)" }}>
            <motion.div className="h-full rounded-full" style={{ background: MINT }} initial={false} animate={{ width: `${Math.max(4, progress * 100)}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </div>
          <Link to="/" aria-label="Sair" className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/10" style={{ color: "rgba(244,241,234,.6)" }}><X className="h-5 w-5" /></Link>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col overflow-x-hidden">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ x: dir * 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -60, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-36 pt-10 sm:px-8 sm:pt-14"
          >
            {step === "intro" && <Intro />}
            {step === "focus" && <Two side={<FocusReply a={a} />}><FocusStep value={a.focus} onPick={(focus) => setA({ ...a, focus })} /></Two>}
            {step === "subs" && <SubsStep subs={a.subs} onChange={(subs) => setA({ ...a, subs })} />}
            {step === "adjust" && <Two side={<AdjustReply a={a} />}><AdjustStep subs={a.subs} onChange={(subs) => setA({ ...a, subs })} /></Two>}
            {step === "payment" && <Two side={<PaymentReply a={a} />}><PaymentStep value={a.payment} onPick={(payment) => setA({ ...a, payment })} /></Two>}
            {step === "income" && <IncomeStep value={a.income ?? null} onPick={(income) => setA({ ...a, income })} />}
            {step === "incomeR" && <IncomeMoment a={a} />}
            {step === "invest" && <InvestStep value={a.invest ?? null} onPick={(invest) => setA({ ...a, invest })} />}
            {step === "investR" && <InvestMoment a={a} />}
            {step === "sharing" && <SharingStep value={a.sharing} onPick={(sharing) => setA({ ...a, sharing })} />}
            {step === "sharingR" && <SharingMoment a={a} />}
            {step === "remind" && <Two side={<RemindReply a={a} />}><RemindStep value={a.remindDays} onPick={(remindDays) => setA({ ...a, remindDays })} /></Two>}
            {step === "result" && <Result a={a} />}
            {step === "account" && <Account a={a} redirect={redirect} signUp={signUp} fromInvite={fromInvite} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* rodapé fixo com o botão de continuar */}
      {step !== "account" && (
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t px-5 py-4 sm:px-8 sm:py-5" style={{ background: "rgba(11,16,14,.92)", borderColor: "rgba(244,241,234,.08)", backdropFilter: "blur(12px)" }}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <p className="hidden text-sm sm:block" style={{ color: "rgba(244,241,234,.45)" }}>
              {step === "subs" ? (a.subs.length ? `${a.subs.length} de ${FREE_LIMIT} no plano grátis` : "Pode pular se preferir cadastrar depois") : step === "intro" ? "Leva cerca de 1 minuto" : "Enter também avança"}
            </p>
            <button
              onClick={next}
              disabled={!canGo[step]}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-8 text-[15px] font-semibold transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35 sm:w-auto sm:min-w-[200px]"
              style={{ background: MINT, color: INK }}
            >
              {step === "intro" ? "Começar" : step === "subs" && a.subs.length === 0 ? "Pular" : step === "result" ? "Criar minha conta" : step.endsWith("R") ? "Entendi, continuar" : "Continuar"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
};

/* ---------- peças ---------- */

const Q = ({ kicker, title, sub }: { kicker?: string; title: ReactNode; sub?: string }) => (
  <div className="mb-8 sm:mb-10">
    {kicker && <p className="mb-3 text-xs uppercase tracking-[0.22em]" style={{ color: MINT }}>{kicker}</p>}
    <h1 className="text-[2.2rem] leading-[1.02] tracking-[-0.02em] sm:text-[3rem]" style={serif}>{title}</h1>
    {sub && <p className="mt-3 max-w-xl text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>{sub}</p>}
  </div>
);

const Option = ({ selected, onClick, icon, title, desc, compact }: { selected: boolean; onClick: () => void; icon: ReactNode; title: string; desc?: string; compact?: boolean }) => (
  <motion.button
    type="button"
    onClick={onClick}
    whileTap={{ scale: 0.98 }}
    aria-pressed={selected}
    className={`flex w-full items-center rounded-2xl border-2 text-left transition-colors sm:gap-4 sm:p-5 ${compact ? "gap-2 p-3" : "gap-4 p-4"}`}
    style={{
      borderColor: selected ? MINT : "rgba(244,241,234,.1)",
      background: selected ? "rgba(31,209,138,.08)" : "rgba(244,241,234,.03)",
      boxShadow: selected ? "none" : "0 3px 0 rgba(244,241,234,.06)",
    }}
  >
    <span className={`${compact ? "hidden sm:grid" : "grid"} h-11 w-11 shrink-0 place-items-center rounded-xl`} style={{ background: selected ? MINT : "rgba(244,241,234,.07)", color: selected ? INK : PAPER }}>{icon}</span>
    <span className="min-w-0 flex-1">
      <span className={`block font-semibold ${compact ? "text-[14px] leading-snug sm:text-[16px]" : "text-[16px]"}`}>{title}</span>
      {desc && <span className="mt-0.5 block text-sm" style={{ color: "rgba(244,241,234,.55)" }}>{desc}</span>}
    </span>
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors" style={{ borderColor: selected ? MINT : "rgba(244,241,234,.2)", background: selected ? MINT : "transparent" }}>
      {selected && <Check className="h-3.5 w-3.5" style={{ color: INK }} strokeWidth={3} />}
    </span>
  </motion.button>
);

/* ---------- passos ---------- */

const Intro = () => (
  <div className="flex flex-1 flex-col justify-center">
    <Q kicker="Começar grátis" title={<>Vamos montar o seu painel.</>} sub="Algumas perguntas rápidas sobre o que você paga todo mês. No fim, sua conta já nasce com as assinaturas cadastradas e os avisos configurados." />
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        [<Repeat key="r" className="h-5 w-5" />, "Marque suas assinaturas", "Netflix, Spotify, academia..."],
        [<Banknote key="b" className="h-5 w-5" />, "Veja o total do mês", "e quanto isso dá no ano"],
        [<Receipt key="c" className="h-5 w-5" />, "Escolha quando ser avisado", "antes de cada cobrança"],
      ].map(([icon, t, d], k) => (
        <div key={k} className="rounded-2xl border p-5" style={{ borderColor: "rgba(244,241,234,.1)", background: "rgba(244,241,234,.03)" }}>
          <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: "rgba(31,209,138,.12)", color: MINT }}>{icon}</span>
          <p className="mt-4 font-semibold">{t}</p>
          <p className="text-sm" style={{ color: "rgba(244,241,234,.55)" }}>{d}</p>
        </div>
      ))}
    </div>
  </div>
);

const FocusStep = ({ value, onPick }: { value: Focus | null; onPick: (v: Focus) => void }) => (
  <>
    <Q kicker="1 de 8" title="O que mais pesa no seu mês hoje?" sub="Assim a gente sabe por onde começar com você." />
    <div className="grid gap-3">
      <Option selected={value === "assinaturas"} onClick={() => onPick("assinaturas")} icon={<Repeat className="h-5 w-5" />} title="Assinaturas" desc="Streaming, apps, academia, nuvem" />
      <Option selected={value === "fatura"} onClick={() => onPick("fatura")} icon={<CreditCard className="h-5 w-5" />} title="Fatura do cartão" desc="Saber quanto vai vir antes de fechar" />
      <Option selected={value === "parcelas"} onClick={() => onPick("parcelas")} icon={<FileText className="h-5 w-5" />} title="Parcelas e financiamentos" desc="Quantas faltam e quando acabam" />
      <Option selected={value === "dividas"} onClick={() => onPick("dividas")} icon={<HandCoins className="h-5 w-5" />} title="Dívidas e empréstimos" desc="O que devo e o que me devem" />
      <Option selected={value === "tudo"} onClick={() => onPick("tudo")} icon={<LayoutGrid className="h-5 w-5" />} title="Quero ver tudo junto" />
    </div>
  </>
);

const SubsStep = ({ subs, onChange }: { subs: PickedSub[]; onChange: (s: PickedSub[]) => void }) => {
  const [shake, setShake] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const toggle = (name: string, price: number) => {
    setLimitHit(false);
    if (subs.some((s) => s.name === name)) return onChange(subs.filter((s) => s.name !== name));
    if (subs.length >= FREE_LIMIT) {
      setShake(name);
      setLimitHit(true);
      setTimeout(() => setShake(null), 400);
      return;
    }
    // dias diferentes por padrão (5, 10, 15...), pra ninguém começar com tudo caindo no mesmo dia
    const used = new Set(subs.map((s) => s.day));
    const day = [5, 10, 15, 20, 25, 28].find((d) => !used.has(d)) ?? today;
    onChange([...subs, { name, value: price, day }]);
  };
  return (
    <Two side={<SubsReply subs={subs} limitHit={limitHit} />}>
      <Q kicker="2 de 8" title="Quais destas você paga?" sub={`Marque até ${FREE_LIMIT}. Os valores são sugestões e você ajusta no próximo passo.`} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {CATALOG.map((c) => {
          const on = subs.some((s) => s.name === c.name);
          return (
            <motion.button
              key={c.name}
              type="button"
              onClick={() => toggle(c.name, c.price)}
              animate={shake === c.name ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              whileTap={{ scale: 0.96 }}
              aria-pressed={on}
              className="relative flex flex-col items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors"
              style={{ borderColor: on ? MINT : "rgba(244,241,234,.1)", background: on ? "rgba(31,209,138,.08)" : "rgba(244,241,234,.03)" }}
            >
              <BrandBadge name={c.name} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{c.name}</span>
                <span className="text-xs tabular-nums" style={{ color: "rgba(244,241,234,.5)" }}>~{brl(c.price)}/mês</span>
              </span>
              {on && <span className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full" style={{ background: MINT }}><Check className="h-3 w-3" style={{ color: INK }} strokeWidth={3} /></span>}
            </motion.button>
          );
        })}
      </div>
      {/* celular: resumo fixo acima do botão, pra ver a soma sem rolar */}
      {subs.length > 0 && <SubsMiniBar subs={subs} limitHit={limitHit} />}
    </Two>
  );
};

const SubsMiniBar = ({ subs, limitHit }: { subs: PickedSub[]; limitHit: boolean }) => {
  const you = digitalTotal(subs);
  const diff = you - AVG_MONTH;
  return (
    <div className="fixed inset-x-3 bottom-[84px] z-20 rounded-2xl border px-4 py-3 text-sm shadow-2xl lg:hidden" style={{ background: "#151B18", borderColor: "rgba(244,241,234,.12)" }}>
      {limitHit ? <span>O plano grátis guarda até {FREE_LIMIT}. Tire uma pra trocar.</span> : (
        <div className="flex items-center justify-between gap-3">
          <span><b className="tabular-nums">{brl(subs.reduce((t, s) => t + s.value, 0))}</b>/mês</span>
          {you > 0 && <span className="text-xs" style={{ color: diff > 0 ? CORAL : MINT }}>{diff > 0 ? `${brl(diff)} acima da média` : `${brl(-diff)} abaixo da média`}</span>}
        </div>
      )}
    </div>
  );
};

const AdjustStep = ({ subs, onChange }: { subs: PickedSub[]; onChange: (s: PickedSub[]) => void }) => {
  const set = (name: string, patch: Partial<PickedSub>) => onChange(subs.map((s) => (s.name === name ? { ...s, ...patch } : s)));
  return (
    <>
      <Q kicker="3 de 8" title="Quanto e em que dia cada uma cobra?" sub="Se não lembrar agora, deixe como está. Dá pra mudar depois no painel." />
      <div className="space-y-2.5">
        {subs.map((s) => (
          <div key={s.name} className="flex flex-wrap items-center gap-3 rounded-2xl border p-3.5 sm:flex-nowrap" style={{ borderColor: "rgba(244,241,234,.1)", background: "rgba(244,241,234,.03)" }}>
            <BrandBadge name={s.name} size={36} />
            <span className="min-w-0 flex-1 truncate font-semibold">{s.name}</span>
            <label className="flex items-center gap-2 rounded-xl border px-3 focus-within:border-[#1FD18A]/60" style={{ borderColor: "rgba(244,241,234,.12)" }}>
              <span className="text-sm" style={{ color: "rgba(244,241,234,.5)" }}>R$</span>
              <AmountInput
                step="0.01"
                min={0}
                aria-label={`Valor de ${s.name}`}
                defaultValue={s.value}
                onChange={(e) => set(s.name, { value: Number(e.target.value) || 0 })}
                className="h-11 w-24 bg-transparent text-base tabular-nums outline-hidden"
              />
            </label>
            <div className="flex items-center rounded-xl border" style={{ borderColor: "rgba(244,241,234,.12)" }}>
              <button type="button" aria-label="Dia anterior" onClick={() => set(s.name, { day: s.day > 1 ? s.day - 1 : 31 })} className="grid h-11 w-9 place-items-center text-white/60 hover:text-white"><Minus className="h-4 w-4" /></button>
              <span className="w-16 text-center text-sm tabular-nums">dia {s.day}</span>
              <button type="button" aria-label="Próximo dia" onClick={() => set(s.name, { day: s.day < 31 ? s.day + 1 : 1 })} className="grid h-11 w-9 place-items-center text-white/60 hover:text-white"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

const PaymentStep = ({ value, onPick }: { value: Payment | null; onPick: (v: Payment) => void }) => (
  <>
    <Q kicker="4 de 8" title="Como você paga a maioria delas?" sub="Usamos isso pra somar o que cai na fatura do cartão." />
    <div className="grid gap-3 sm:grid-cols-2">
      <Option selected={value === "credit"} onClick={() => onPick("credit")} icon={<CreditCard className="h-5 w-5" />} title="Cartão de crédito" />
      <Option selected={value === "debit"} onClick={() => onPick("debit")} icon={<Landmark className="h-5 w-5" />} title="Débito na conta" />
      <Option selected={value === "pix"} onClick={() => onPick("pix")} icon={<Banknote className="h-5 w-5" />} title="Pix" />
      <Option selected={value === "boleto"} onClick={() => onPick("boleto")} icon={<Receipt className="h-5 w-5" />} title="Boleto" />
    </div>
  </>
);

const SharingStep = ({ value, onPick }: { value: Sharing | null; onPick: (v: Sharing) => void }) => (
  <>
    <Q kicker="7 de 8" title="Você divide alguma conta com alguém?" />
    <div className="grid gap-3">
      <Option selected={value === "sozinho"} onClick={() => onPick("sozinho")} icon={<User className="h-5 w-5" />} title="Não, pago tudo sozinho" />
      <Option selected={value === "casal"} onClick={() => onPick("casal")} icon={<Heart className="h-5 w-5" />} title="Sim, com meu parceiro ou parceira" desc="O +Couple junta as contas da casa num espaço só" />
      <Option selected={value === "grupo"} onClick={() => onPick("grupo")} icon={<Users className="h-5 w-5" />} title="Sim, com amigos ou família" desc="O +Share divide a assinatura e mostra quem já pagou" />
    </div>
  </>
);

const RemindStep = ({ value, onPick }: { value: number | null; onPick: (v: number) => void }) => (
  <>
    <Q kicker="8 de 8" title="Quando quer ser avisado antes de uma cobrança?" sub="O aviso chega por e-mail. Você muda isso quando quiser." />
    <div className="grid gap-3">
      {[[1, "1 dia antes", "Em cima da hora"], [3, "3 dias antes", "Dá tempo de cancelar"], [7, "7 dias antes", "Com folga"]].map(([d, t, s]) => (
        <Option key={d} selected={value === d} onClick={() => onPick(d as number)} icon={<span className="text-lg font-semibold tabular-nums">{d}</span>} title={t as string} desc={s as string} />
      ))}
    </div>
  </>
);

const Result = ({ a }: { a: OnboardingAnswers }) => {
  const month = a.subs.reduce((s, x) => s + x.value, 0);
  const upcoming = useMemo(
    () => [...a.subs].map((s) => ({ ...s, date: nextDate(s.day) })).sort((x, y) => x.date.localeCompare(y.date)),
    [a.subs],
  );
  const first = upcoming[0];
  const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");

  return (
    <>
      <Q kicker="Seu painel" title={a.subs.length ? <>Isso é o que sai todo mês <em style={{ color: MINT }}>só de assinatura.</em></> : "Seu painel está pronto pra começar."} />
      {a.subs.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr]">
          <div className="rounded-3xl p-6" style={{ background: DEEP }}>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "rgba(244,241,234,.6)" }}>Por mês</p>
            <p className="mt-1 text-6xl tabular-nums tracking-[-0.03em]" style={serif}>{brl(month)}</p>
            <p className="mt-3 text-sm" style={{ color: "rgba(244,241,234,.75)" }}>
              São <b style={{ color: CORAL }}>{brl(month * 12)}</b> por ano em {a.subs.length} assinatura{a.subs.length > 1 ? "s" : ""}.
            </p>
            {first && a.remindDays && (
              <p className="mt-5 rounded-xl px-3 py-2 text-sm" style={{ background: "rgba(11,16,14,.35)" }}>
                Próxima cobrança: <b>{first.name}</b> em {fmt(first.date)}. {a.remindDays === 1 ? "Você será avisado na véspera." : `Você será avisado ${a.remindDays} dias antes e de novo na véspera.`}
              </p>
            )}
          </div>
          <div className="rounded-3xl border p-4" style={{ borderColor: "rgba(244,241,234,.1)" }}>
            {upcoming.map((s) => (
              <div key={s.name} className="flex items-center gap-3 border-b py-2.5 last:border-0" style={{ borderColor: "rgba(244,241,234,.07)" }}>
                <BrandBadge name={s.name} size={30} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.name}</span>
                <span className="text-xs" style={{ color: "rgba(244,241,234,.5)" }}>{fmt(s.date)}</span>
                <span className="w-20 text-right text-sm tabular-nums">{brl(s.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {a.subs.length > 0 && <div className="mt-6 max-w-2xl"><ResultReply a={a} /></div>}
      <ul className="mt-6 space-y-2 text-[15px]" style={{ color: "rgba(244,241,234,.8)" }}>
        {a.sharing === "casal" && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />Depois de entrar, convide quem divide as contas com você pelo +Couple.</li>}
        {a.sharing === "grupo" && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />Depois de entrar, divida as assinaturas pelo +Share.</li>}
        <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />Grátis até {FREE_LIMIT} assinaturas, sem cartão de crédito.</li>
      </ul>
    </>
  );
};

const Account = ({ a, redirect, signUp, fromInvite }: {
  a: OnboardingAnswers; redirect: string; fromInvite: boolean;
  signUp: (email: string, password: string, name: string, next?: string, extra?: Record<string, unknown>) => Promise<unknown>;
}) => {
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState<"idle" | "sending" | "sent" | "fail">("idle");
  const strong = passwordStrength(pass).strength >= 80;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!strong) return toast.error("A senha ainda está fraca");
    if (pass !== confirm) return toast.error("As senhas não são iguais");
    const data = new FormData(e.currentTarget);
    const email = (data.get("email") as string).trim();
    // guarda as respostas; o painel importa assim que a conta entrar (mesmo depois de confirmar o e-mail)
    if (!fromInvite) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...a, email }));
    setLoading(true);
    // renda e investimento não vão pro perfil de login (que viaja no token): vão pra user_dashboard_prefs depois do login
    const { subs: _subs, income: _income, invest: _invest, ...answers } = a;
    const res = (await signUp(email, pass, data.get("name") as string, redirect, fromInvite ? {} : { onboarding: { ...answers, subs: a.subs.map((x) => x.name), at: new Date().toISOString() } })) as { error?: unknown; needsConfirmation?: boolean } | undefined;
    setLoading(false);
    if (!res?.error) sessionStorage.removeItem(STATE_KEY);
    if (!res?.error && res?.needsConfirmation) setSentTo(email);
  };

  if (sentTo) {
    return (
      <div className="mx-auto w-full max-w-[420px]">
        <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: MINT, color: INK }}><MailCheck className="h-7 w-7" /></span>
        <Q kicker="Falta um passo" title="Confirme seu e-mail" sub={`Mandamos um link pra ${sentTo}. Abra o e-mail e toque em confirmar. Depois é só entrar, e o seu painel já vai estar montado.`} />
        <p className="text-sm" style={{ color: "rgba(244,241,234,.6)" }}>Não chegou? Olhe a caixa de spam ou promoções.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Link to={fromInvite ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth"} className="inline-flex items-center justify-center rounded-full px-6 py-3.5 font-semibold" style={{ background: MINT, color: INK }}>Já confirmei, entrar</Link>
          <button type="button" disabled={resent === "sending" || resent === "sent"}
            onClick={async () => { setResent("sending"); setResent((await resendConfirmation(sentTo, redirect)) ? "fail" : "sent"); }}
            className="rounded-full border px-6 py-3.5 text-sm disabled:opacity-60" style={{ borderColor: "rgba(244,241,234,.2)" }}>
            {resent === "sent" ? "Link enviado de novo" : resent === "sending" ? "Enviando..." : resent === "fail" ? "Não deu pra enviar. Tentar de novo" : "Reenviar o link"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <Q kicker={fromInvite ? "Convite" : "Último passo"} title="Crie sua conta" sub={fromInvite ? "Crie a conta pra aceitar o convite." : "Pra salvar o seu painel. Grátis, sem cartão de crédito."} />
      <div className="mb-5">
        {/* Sem e-mail ainda: o painel importa as respostas na conta que voltar do Google ou da Apple. */}
        <SocialButtons redirect={redirect} onStart={() => { if (!fromInvite) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...a, email: "" })); }} />
      </div>
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Nome" htmlFor="name"><TextInput id="name" name="name" autoComplete="name" placeholder="Como você se chama" required autoFocus /></Field>
        <Field label="E-mail" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required /></Field>
        <Field label="Senha" htmlFor="password" hint={pass && <StrengthHint value={pass} />}>
          <PasswordInput id="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" required minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} />
        </Field>
        <Field label="Repita a senha" htmlFor="confirm" hint={confirm && pass !== confirm && <p className="text-xs text-[#FF5B3A]">As senhas não são iguais</p>}>
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" disabled={loading || !strong || pass !== confirm} className="mt-7!">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Criando conta</> : "Criar conta grátis"}
        </PrimaryButton>
      </form>
      <p className="mt-6 text-sm" style={{ color: "rgba(244,241,234,.6)" }}>
        Já tem conta? <Link to={fromInvite ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth"} className="font-medium hover:underline" style={{ color: MINT }}>Entrar</Link>
      </p>
      <p className="mt-8 text-xs" style={{ color: "rgba(244,241,234,.4)" }}>
        Ao criar a conta, você concorda com os <Link to="/terms" className="underline underline-offset-2">Termos de Serviço</Link> e a <Link to="/privacy" className="underline underline-offset-2">Política de Privacidade</Link>.
      </p>
    </div>
  );
};

/* ---------- respostas do +Ctrl (calculadas só com o que a pessoa respondeu + pesquisas citadas) ---------- */

const Two = ({ children, side }: { children: ReactNode; side: ReactNode }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
    <div>{children}</div>
    <div className="lg:sticky lg:top-28 lg:self-start lg:pt-24">{side}</div>
  </div>
);

const digitalTotal = (subs: PickedSub[]) => subs.filter((s) => !NON_DIGITAL.has(s.name)).reduce((t, s) => t + s.value, 0);
const year = (v: number) => brl(v * 12);

const FocusReply = ({ a }: { a: OnboardingAnswers }) => {
  if (!a.focus) return <Coach id="focus-0" text="Escolha uma opção. Eu te conto o que costuma acontecer com quem está no mesmo lugar." />;
  const map: Record<Focus, { text: ReactNode; viz?: ReactNode; source?: string }> = {
    assinaturas: {
      text: <>Boa, é onde mais dinheiro escapa sem ninguém perceber. <b>{UNUSED_PCT}% dos brasileiros</b> pagam por pelo menos uma assinatura que nem usam.</>,
      viz: <><People highlight={3} /><p className="mt-2 text-xs" style={{ color: "rgba(244,241,234,.6)" }}>Cerca de 3 em cada 10 pessoas</p></>,
      source: "Bango, 2024",
    },
    fatura: {
      text: <>Faz sentido. A maior parte das assinaturas cai justamente no cartão: <b>{PAY_SPLIT.credit}%</b> das pessoas pagam assim. Por isso a fatura vira uma caixa-preta.</>,
      viz: <PaySplit split={PAY_SPLIT} mine="credit" />,
      source: PAY_SOURCE,
    },
    parcelas: { text: <>Parcela pequena engana, porque some no meio da fatura. No painel, cada uma mostra quantas faltam e o mês em que acaba. Daqui a pouco você vê o resumo.</> },
    dividas: { text: <>Sem julgamento. Colocar tudo num lugar só já é o passo mais difícil, e você acabou de dar. Depois a gente organiza o que vence primeiro.</> },
    tudo: { text: <>Então vamos montar o mês inteiro: assinaturas, fatura, parcelas e dívidas na mesma tela. Começando pelas assinaturas, que são as mais fáceis de esquecer.</> },
  };
  const r = map[a.focus];
  return <Coach id={`focus-${a.focus}`} text={r.text} source={r.source}>{r.viz}</Coach>;
};

const SubsReply = ({ subs, limitHit }: { subs: PickedSub[]; limitHit: boolean }) => {
  const you = digitalTotal(subs);
  const hasGym = subs.some((s) => NON_DIGITAL.has(s.name));
  if (limitHit) {
    return <Coach autoScroll={false} id="limit" text={<>O plano grátis guarda até <b>{FREE_LIMIT} assinaturas</b>. Tire uma pra trocar, ou cadastre as outras depois no Premium.</>} />;
  }
  if (!subs.length) return <Coach id="subs-0" text="Vai marcando o que você paga. Eu vou somando aqui e comparando com a média do brasileiro." />;
  const diff = you - AVG_MONTH;
  const text = you === 0
    ? <>Academia não entra na comparação, porque a média que eu uso é só de assinaturas digitais. Marque também as de streaming, música, nuvem...</>
    : diff < -AVG_MONTH * 0.15
      ? <>Você está <b style={{ color: MINT }}>{brl(-diff)} abaixo da média</b> do brasileiro. Mesmo assim, isso dá <b>{year(you)} por ano</b>.</>
      : diff > AVG_MONTH * 0.15
        ? <>Você já está <b style={{ color: CORAL }}>{brl(diff)} acima da média</b>. Em um ano são <b>{year(you)}</b>. No painel dá pra ver qual delas pesa mais.</>
        : <>Você está bem na média do brasileiro: <b>{brl(you)} por mês</b>, ou {year(you)} por ano.</>;
  return (
    <Coach autoScroll={false} id={`subs-${subs.length}-${Math.round(you)}`} text={<>{text}{hasGym && you > 0 && <span className="mt-2 block text-sm" style={{ color: "rgba(244,241,234,.6)" }}>A academia fica de fora dessa comparação, que é só de assinaturas digitais.</span>}</>} source={you > 0 ? AVG_SOURCE : undefined}>
      {you > 0 && <VersusBars you={you} avg={AVG_MONTH} />}
    </Coach>
  );
};

const AdjustReply = ({ a }: { a: OnboardingAnswers }) => {
  const sorted = [...a.subs].sort((x, y) => x.day - y.day);
  const close = new Set<string>();
  let pair: [PickedSub, PickedSub] | null = null;
  for (let k = 1; k < sorted.length; k++) {
    if (sorted[k].day - sorted[k - 1].day <= 3) {
      close.add(sorted[k].name); close.add(sorted[k - 1].name);
      pair ??= [sorted[k - 1], sorted[k]];
    }
  }
  const total = a.subs.reduce((t, s) => t + s.value, 0);
  const text = sorted.length === 1
    ? <>Uma cobrança só, todo dia <b>{sorted[0].day}</b>: <b>{brl(total)}</b> por mês. Vou te avisar antes dela.</>
    : pair
    ? <><b>{pair[0].name}</b> (dia {pair[0].day}) e <b>{pair[1].name}</b> (dia {pair[1].day}) caem quase juntas. Nesses dias saem <b>{brl(pair[0].value + pair[1].value)}</b> de uma vez. Vou te avisar antes das duas.</>
    : <>As cobranças estão espalhadas pelo mês, o que ajuda a não levar susto. No total são <b>{brl(total)}</b> por mês.</>;
  return <Coach id={`adj-${sorted.map((s) => s.day).join("-")}`} text={text}><MonthStrip subs={a.subs} close={close} /></Coach>;
};

const PaymentReply = ({ a }: { a: OnboardingAnswers }) => {
  if (!a.payment) return <Coach id="pay-0" text="Escolha uma. Te mostro como as outras pessoas pagam." />;
  const t: Record<Payment, ReactNode> = {
    credit: <>Você está com a maioria: <b>{PAY_SPLIT.credit}%</b> pagam assinatura no cartão. O lado ruim é que tudo se mistura na fatura, e é isso que o painel separa pra você.</>,
    pix: <>Só <b>{PAY_SPLIT.pix}%</b> pagam no Pix. Seja Pix na mão ou Pix Automático, o aviso antes do vencimento ajuda a ter o dinheiro na conta no dia.</>,
    debit: <><b>{PAY_SPLIT.debit}%</b> pagam no débito. O dinheiro sai sozinho da conta, então vale saber o dia exato de cada uma.</>,
    boleto: <>Só <b>{PAY_SPLIT.boleto}%</b> ainda usam boleto. Boleto esquecido vira multa e juros, então os avisos vão trabalhar por você.</>,
  };
  return <Coach id={`pay-${a.payment}`} text={t[a.payment]} source={PAY_SOURCE}><PaySplit split={PAY_SPLIT} mine={a.payment} /></Coach>;
};

const RemindReply = ({ a }: { a: OnboardingAnswers }) => {
  if (!a.remindDays) return <Coach id="rem-0" text="Pensa assim: quanto tempo você precisa pra decidir se cancela antes de renovar?" />;
  const t: Record<number, ReactNode> = {
    1: <>Em cima da hora. Dá pra se preparar pro débito, mas às vezes não dá tempo de cancelar uma renovação. Você muda isso quando quiser.</>,
    3: <>Três dias é tempo de cancelar antes de renovar, se quiser. E na véspera chega mais um lembrete.</>,
    7: <>Uma semana de folga pra decidir com calma. E na véspera chega mais um lembrete.</>,
  };
  return <Coach id={`rem-${a.remindDays}`} text={t[a.remindDays]}><ReminderLine days={a.remindDays} /></Coach>;
};

const ResultReply = ({ a }: { a: OnboardingAnswers }) => {
  const you = digitalTotal(a.subs);
  if (!you) return null;
  const cheapest = [...a.subs].filter((s) => !NON_DIGITAL.has(s.name)).sort((x, y) => x.value - y.value)[0];
  return (
    <Coach autoScroll={false} id="result" source={AVG_SOURCE} text={<>
      {you > AVG_MONTH ? <>Você está <b style={{ color: CORAL }}>{brl(you - AVG_MONTH)} acima</b> da média em assinaturas digitais.</> : <>Você está <b style={{ color: MINT }}>{brl(AVG_MONTH - you)} abaixo</b> da média em assinaturas digitais.</>}
      {" "}Se só uma delas for daquelas que ninguém usa, cortar a mais barata ({cheapest.name}) já devolve <b>{year(cheapest.value)} por ano</b>.
    </>}>
      <VersusBars you={you} avg={AVG_MONTH} />
    </Coach>
  );
};

/* ---------- renda, investimento e as telas de resposta ---------- */

const IncomeStep = ({ value, onPick }: { value: Income | null; onPick: (v: Income) => void }) => (
  <>
    <Q kicker="5 de 8" title="Quanto entra por mês, mais ou menos?" sub="Renda líquida, já com descontos. Serve só pra montar o seu painel. Se preferir, pode não dizer." />
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {INCOME.map((x) => (
        <Option key={x.id} selected={value === x.id} onClick={() => onPick(x.id)} icon={<Banknote className="h-5 w-5" />} title={x.label} compact />
      ))}
    </div>
  </>
);

const InvestStep = ({ value, onPick }: { value: Invest | null; onPick: (v: Invest) => void }) => (
  <>
    <Q kicker="6 de 8" title="Você costuma guardar ou investir dinheiro?" />
    <div className="grid gap-3">
      <Option selected={value === "regular"} onClick={() => onPick("regular")} icon={<Landmark className="h-5 w-5" />} title="Sim, todo mês" />
      <Option selected={value === "asvezes"} onClick={() => onPick("asvezes")} icon={<Repeat className="h-5 w-5" />} title="Às vezes, quando sobra" />
      <Option selected={value === "quero"} onClick={() => onPick("quero")} icon={<ArrowRight className="h-5 w-5" />} title="Ainda não, mas quero começar" />
      <Option selected={value === "nao"} onClick={() => onPick("nao")} icon={<Minus className="h-5 w-5" />} title="Não, hoje não dá" />
    </div>
  </>
);

const IncomeMoment = ({ a }: { a: OnboardingAnswers }) => {
  const mid = incomeMid(a.income);
  const subs = a.subs.reduce((t, s) => t + s.value, 0);
  if (!mid) {
    return <Moment kicker="Tudo bem" title="A renda é opcional.">
      <p>Sem ela, o painel mostra quanto sai. Quando quiser comparar com quanto entra, é só preencher no Planejador.</p>
    </Moment>;
  }
  const pct = subs ? Math.round((subs / mid) * 100) : 0;
  const ofWants = subs ? Math.round((subs / (mid * 0.5)) * 100) : 0;
  return (
    <Moment kicker="Seu orçamento" title={subs
      ? <>Suas assinaturas levam <span style={{ color: pct >= 10 ? CORAL : MINT }}>{pct}%</span> do que entra por mês.</>
      : <>Com essa renda, seu mês fica assim.</>}>
      <p>
        Pela regra 50/30/20, que o painel usa como ponto de partida, metade vai pro essencial, 30% pros desejos e 20% pra guardar.
        {subs > 0 && <> No painel, as assinaturas contam como gasto fixo, junto com o essencial, e já ocupam <b style={{ color: PAPER }}>{ofWants}%</b> dessa parte.</>}
      </p>
      <BudgetBars income={mid} subs={subs} />
      <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Conta feita com o meio da faixa que você escolheu. No painel você coloca o valor exato.</p>
    </Moment>
  );
};

const InvestMoment = ({ a }: { a: OnboardingAnswers }) => {
  const mid = incomeMid(a.income);
  const cheapest = [...a.subs].sort((x, y) => x.value - y.value)[0];
  if (a.invest === "regular") {
    return <Moment kicker="Guardar" title="Você já guarda todo mês.">
      <p>O Planejador do painel já começa com a divisão 50/30/20 e mostra quanto dos seus gastos fixos cabe na parte do essencial.</p>
      {mid && <p>Na regra 50/30/20, a parte de guardar com a sua renda seria por volta de <b style={{ color: MINT }}>{brl(mid * 0.2)}</b> por mês.</p>}
    </Moment>;
  }
  if (a.invest === "asvezes") {
    return <Moment kicker="Guardar" title="Seu Planejador já começa com a parte de guardar separada.">
      {mid ? <>
        <p>Com a sua renda, os 20% de guardar seriam uns <b style={{ color: MINT }}>{brl(mid * 0.2)}</b> por mês. Mantendo isso, em um ano:</p>
        <SavingsGrow monthly={mid * 0.2} />
        <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Só o valor guardado, sem contar rendimento. Não é recomendação de investimento.</p>
      </> : <p>Quando quiser, coloque a sua renda no Planejador e ele separa 20% pra guardar.</p>}
    </Moment>;
  }
  if (a.invest === "nao") {
    return <Moment kicker="Sem pressa" title="Primeiro, saber pra onde vai o dinheiro.">
      <p>Organizar as contas vem antes. O painel mostra tudo o que sai no mês, e o Planejador mostra quanto disso é gasto fixo.</p>
    </Moment>;
  }
  // quero começar
  const base = cheapest?.value ?? 30;
  return (
    <Moment kicker="Dá pra começar pequeno" title={cheapest
      ? <>Se você guardar o valor da <span style={{ color: MINT }}>{cheapest.name}</span> todo mês, em um ano são {brl(base * 12)}.</>
      : <>Guardando {brl(base)} por mês, em um ano são {brl(base * 12)}.</>}>
      <SavingsGrow monthly={base} />
      <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Só o valor guardado, sem contar rendimento. Não é recomendação de investimento.</p>
    </Moment>
  );
};

const SharingMoment = ({ a }: { a: OnboardingAnswers }) => {
  const top = [...a.subs].filter((s) => SHAREABLE.has(s.name)).sort((x, y) => y.value - x.value)[0];
  const card = (on: boolean, icon: ReactNode, t: string, d: string) => (
    <div className="flex-1 rounded-2xl border p-4" style={{ borderColor: on ? MINT : "rgba(244,241,234,.1)", background: on ? "rgba(31,209,138,.08)" : "rgba(244,241,234,.03)" }}>
      <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: on ? MINT : "rgba(244,241,234,.08)", color: on ? INK : PAPER }}>{icon}</span>
      <p className="mt-3 font-semibold" style={{ color: PAPER }}>{t}</p>
      <p className="text-sm" style={{ color: "rgba(244,241,234,.6)" }}>{d}</p>
    </div>
  );
  const people = a.sharing === "grupo" ? 4 : 2;
  const title = a.sharing === "sozinho"
    ? <>Hoje você paga tudo sozinho. <span style={{ color: MINT }}>Mas não precisa ser assim.</span></>
    : a.sharing === "casal"
      ? <>Pra quem divide a casa, tem o <span style={{ color: MINT }}>+Couple</span>.</>
      : <>Pra dividir com amigos e família, tem o <span style={{ color: MINT }}>+Share</span>.</>;
  return (
    <Moment kicker="Dividir" title={title}>
      <div className="flex flex-col gap-3 sm:flex-row">
        {card(a.sharing === "casal", <Heart className="h-4 w-4" />, "+Couple", "Um espaço só com as contas da casa. Cada um vê o que pagou e o que falta.")}
        {card(a.sharing === "grupo", <Users className="h-4 w-4" />, "+Share", "Divide uma assinatura e mostra quem já mandou o Pix da parte dele.")}
      </div>
      {top && (
        <>
          <p>Exemplo com a sua <b style={{ color: PAPER }}>{top.name}</b>: dividindo o que você paga hoje em {people}, sua parte cai pra <b style={{ color: MINT }}>{brl(top.value / people)}</b>.</p>
          <SplitBars price={top.value} people={people} />
          <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>O plano família costuma custar mais que o individual e cada serviço tem as próprias regras de quem pode dividir.</p>
        </>
      )}
    </Moment>
  );
};

export default Onboarding;
