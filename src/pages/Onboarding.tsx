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
import { StrengthHint } from "@/components/auth/ResetPasswordDialog";
import { passwordStrength } from "@/components/auth/password";
import {
  AVG_MONTH, AVG_SOURCE, CATALOG, SHAREABLE, FREE_LIMIT, NON_DIGITAL, PAY_SOURCE, PAY_SPLIT, PENDING_KEY, UNUSED_PCT, nextDate, parseBRL,
  INCOME, incomeMid,
  type Focus, type Income, type Invest, type OnboardingAnswers, type Payment, type PickedSub, type Sharing,
} from "@/components/onboarding/data";
import { BudgetBars, Coach, Moment, MonthStrip, PaySplit, People, ReminderLine, SavingsGrow, SplitBars, VersusBars } from "@/components/onboarding/Coach";

const STEPS = ["intro", "focus", "subs", "adjust", "payment", "income", "incomeR", "invest", "investR", "sharing", "sharingR", "remind", "result", "account"] as const;
type Step = (typeof STEPS)[number];

const today = new Date().getDate();
const STATE_KEY = "maisctrl_onboarding_state";

/** "Start free": one question per screen; at the end the account is created with the dashboard already set up. */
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
  // skip the amount step when no subscriptions were picked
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

  // Enter goes forward
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || step === "account" || !canGo[step]) return;
      // a focused button already fires its own click on Enter; text fields do not advance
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
            <button onClick={back} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>
          ) : (
            <Link to="/" aria-label="MaisCtrl" className="grid h-10 w-10 place-items-center"><LogoMark className="h-7 w-7" /></Link>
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

      {/* fixed footer with the continue button */}
      {step !== "account" && (
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t px-5 py-4 sm:px-8 sm:py-5" style={{ background: "rgba(11,16,14,.92)", borderColor: "rgba(244,241,234,.08)", backdropFilter: "blur(12px)" }}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <p className="hidden text-sm sm:block" style={{ color: "rgba(244,241,234,.45)" }}>
              {step === "subs" ? (a.subs.length ? `${a.subs.length} de ${FREE_LIMIT} no plano grátis` : "You can skip this and add them later") : step === "intro" ? "Takes about 1 minute" : "Enter also continues"}
            </p>
            <button
              onClick={next}
              disabled={!canGo[step]}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-8 text-[15px] font-semibold transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35 sm:w-auto sm:min-w-[200px]"
              style={{ background: MINT, color: INK }}
            >
              {step === "intro" ? "Start" : step === "subs" && a.subs.length === 0 ? "Skip" : step === "result" ? "Create my account" : step.endsWith("R") ? "Got it, continue" : "Continue"}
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
    <Q kicker="Start free" title={<>Let's set up your dashboard.</>} sub="A few quick questions about what you pay every month. At the end, your account is created with your subscriptions and alerts already set up." />
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        [<Repeat key="r" className="h-5 w-5" />, "Marque suas assinaturas", "Netflix, Spotify, academia..."],
        [<Banknote key="b" className="h-5 w-5" />, "See your monthly total", "and what that adds up to in a year"],
        [<Receipt key="c" className="h-5 w-5" />, "Choose when to be alerted", "before each charge"],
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
    <Q kicker="1 of 8" title="What weighs most on your month right now?" sub="So we know where to start." />
    <div className="grid gap-3">
      <Option selected={value === "assinaturas"} onClick={() => onPick("assinaturas")} icon={<Repeat className="h-5 w-5" />} title="Assinaturas" desc="Streaming, apps, academia, nuvem" />
      <Option selected={value === "fatura"} onClick={() => onPick("fatura")} icon={<CreditCard className="h-5 w-5" />} title="Credit card bill" desc="Knowing what's coming before it closes" />
      <Option selected={value === "parcelas"} onClick={() => onPick("parcelas")} icon={<FileText className="h-5 w-5" />} title="Parcelas e financiamentos" desc="Quantas faltam e quando acabam" />
      <Option selected={value === "dividas"} onClick={() => onPick("dividas")} icon={<HandCoins className="h-5 w-5" />} title="Debts and loans" desc="What I owe and what's owed to me" />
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
    // different days by default (5, 10, 15...), so nothing starts out hitting on the same day
    const used = new Set(subs.map((s) => s.day));
    const day = [5, 10, 15, 20, 25, 28].find((d) => !used.has(d)) ?? today;
    onChange([...subs, { name, value: price, day }]);
  };
  return (
    <Two side={<SubsReply subs={subs} limitHit={limitHit} />}>
      <Q kicker="2 of 8" title="Which of these do you pay for?" sub={`Pick up to ${FREE_LIMIT}. The amounts are suggestions, and you can adjust them in the next step.`} />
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
      {/* phone: fixed summary above the button so you see the total without scrolling */}
      {subs.length > 0 && <SubsMiniBar subs={subs} limitHit={limitHit} />}
    </Two>
  );
};

const SubsMiniBar = ({ subs, limitHit }: { subs: PickedSub[]; limitHit: boolean }) => {
  const you = digitalTotal(subs);
  const diff = you - AVG_MONTH;
  return (
    <div className="fixed inset-x-3 bottom-[84px] z-20 rounded-2xl border px-4 py-3 text-sm shadow-2xl lg:hidden" style={{ background: "#151B18", borderColor: "rgba(244,241,234,.12)" }}>
      {limitHit ? <span>The free plan holds up to {FREE_LIMIT}. Remove one to swap it.</span> : (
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
      <Q kicker="3 of 8" title="How much is each one, and on which day?" sub="If you don't remember, leave it as is. You can change it later in the dashboard." />
      <div className="space-y-2.5">
        {subs.map((s) => (
          <div key={s.name} className="flex flex-wrap items-center gap-3 rounded-2xl border p-3.5 sm:flex-nowrap" style={{ borderColor: "rgba(244,241,234,.1)", background: "rgba(244,241,234,.03)" }}>
            <BrandBadge name={s.name} size={36} />
            <span className="min-w-0 flex-1 truncate font-semibold">{s.name}</span>
            <label className="flex items-center gap-2 rounded-xl border px-3 focus-within:border-[#1FD18A]/60" style={{ borderColor: "rgba(244,241,234,.12)" }}>
              <span className="text-sm" style={{ color: "rgba(244,241,234,.5)" }}>R$</span>
              <input
                inputMode="decimal"
                aria-label={`Valor de ${s.name}`}
                defaultValue={s.value.toFixed(2).replace(".", ",")}
                onChange={(e) => set(s.name, { value: parseBRL(e.target.value) })}
                className="h-11 w-20 bg-transparent text-base tabular-nums outline-hidden"
              />
            </label>
            <div className="flex items-center rounded-xl border" style={{ borderColor: "rgba(244,241,234,.12)" }}>
              <button type="button" aria-label="Dia anterior" onClick={() => set(s.name, { day: s.day > 1 ? s.day - 1 : 31 })} className="grid h-11 w-9 place-items-center text-white/60 hover:text-white"><Minus className="h-4 w-4" /></button>
              <span className="w-16 text-center text-sm tabular-nums">dia {s.day}</span>
              <button type="button" aria-label="Next day" onClick={() => set(s.name, { day: s.day < 31 ? s.day + 1 : 1 })} className="grid h-11 w-9 place-items-center text-white/60 hover:text-white"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

const PaymentStep = ({ value, onPick }: { value: Payment | null; onPick: (v: Payment) => void }) => (
  <>
    <Q kicker="4 of 8" title="How do you pay for most of them?" sub="We use this to add up what hits your card statement." />
    <div className="grid gap-3 sm:grid-cols-2">
      <Option selected={value === "credit"} onClick={() => onPick("credit")} icon={<CreditCard className="h-5 w-5" />} title="Credit card" />
      <Option selected={value === "debit"} onClick={() => onPick("debit")} icon={<Landmark className="h-5 w-5" />} title="Debit from my bank account" />
      <Option selected={value === "pix"} onClick={() => onPick("pix")} icon={<Banknote className="h-5 w-5" />} title="Pix" />
      <Option selected={value === "boleto"} onClick={() => onPick("boleto")} icon={<Receipt className="h-5 w-5" />} title="Boleto" />
    </div>
  </>
);

const SharingStep = ({ value, onPick }: { value: Sharing | null; onPick: (v: Sharing) => void }) => (
  <>
    <Q kicker="7 of 8" title="Do you split any bills with someone?" />
    <div className="grid gap-3">
      <Option selected={value === "sozinho"} onClick={() => onPick("sozinho")} icon={<User className="h-5 w-5" />} title="No, I pay for everything myself" />
      <Option selected={value === "casal"} onClick={() => onPick("casal")} icon={<Heart className="h-5 w-5" />} title="Yes, with my partner" desc="+Couple puts shared household bills in one place" />
      <Option selected={value === "grupo"} onClick={() => onPick("grupo")} icon={<Users className="h-5 w-5" />} title="Yes, with friends or family" desc="+Share splits a subscription and shows who has paid" />
    </div>
  </>
);

const RemindStep = ({ value, onPick }: { value: number | null; onPick: (v: number) => void }) => (
  <>
    <Q kicker="8 of 8" title="When do you want to be alerted before a charge?" sub="Alerts arrive by email. You can change this anytime." />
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
  const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { day: "2-digit", month: "short" });

  return (
    <>
      <Q kicker="Your dashboard" title={a.subs.length ? <>This is what leaves your account each month <em style={{ color: MINT }}>just for subscriptions.</em></> : "Your dashboard is ready to start."} />
      {a.subs.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr]">
          <div className="rounded-3xl p-6" style={{ background: DEEP }}>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "rgba(244,241,234,.6)" }}>Per month</p>
            <p className="mt-1 text-6xl tabular-nums tracking-[-0.03em]" style={serif}>{brl(month)}</p>
            <p className="mt-3 text-sm" style={{ color: "rgba(244,241,234,.75)" }}>
              That's <b style={{ color: CORAL }}>{brl(month * 12)}</b> a year across {a.subs.length} subscription{a.subs.length > 1 ? "s" : ""}.
            </p>
            {first && a.remindDays && (
              <p className="mt-5 rounded-xl px-3 py-2 text-sm" style={{ background: "rgba(11,16,14,.35)" }}>
                Next charge: <b>{first.name}</b> on {fmt(first.date)}. {a.remindDays === 1 ? "You'll be alerted the day before." : `You'll be alerted ${a.remindDays} days before and again the day before.`}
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
        {a.sharing === "casal" && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />After you log in, invite the person you share bills with through +Couple.</li>}
        {a.sharing === "grupo" && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />Depois de entrar, divida as assinaturas pelo +Share.</li>}
        <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: MINT }} />Free for up to {FREE_LIMIT} subscriptions, no credit card needed.</li>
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
    if (pass !== confirm) return toast.error("Passwords don't match");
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
        <Q kicker="One more step" title="Confirm your email" sub={`We sent a link to ${sentTo}. Open the email and tap confirm. Then just log in, and your dashboard will already be set up.`} />
        <p className="text-sm" style={{ color: "rgba(244,241,234,.6)" }}>Didn't get it? Check your spam or promotions folder.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Link to={fromInvite ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth"} className="inline-flex items-center justify-center rounded-full px-6 py-3.5 font-semibold" style={{ background: MINT, color: INK }}>Já confirmei, entrar</Link>
          <button type="button" disabled={resent === "sending" || resent === "sent"}
            onClick={async () => { setResent("sending"); setResent((await resendConfirmation(sentTo, redirect)) ? "fail" : "sent"); }}
            className="rounded-full border px-6 py-3.5 text-sm disabled:opacity-60" style={{ borderColor: "rgba(244,241,234,.2)" }}>
            {resent === "sent" ? "Link sent again" : resent === "sending" ? "Sending..." : resent === "fail" ? "Couldn't send. Try again" : "Resend the link"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <Q kicker={fromInvite ? "Invite" : "Last step"} title="Create your account" sub={fromInvite ? "Create an account to accept the invite." : "To save your dashboard. Free, no credit card needed."} />
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Name" htmlFor="name"><TextInput id="name" name="name" autoComplete="name" placeholder="Your name" required autoFocus /></Field>
        <Field label="E-mail" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required /></Field>
        <Field label="Senha" htmlFor="password" hint={pass && <StrengthHint value={pass} />}>
          <PasswordInput id="password" autoComplete="new-password" placeholder="At least 8 characters" required minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} />
        </Field>
        <Field label="Repeat password" htmlFor="confirm" hint={confirm && pass !== confirm && <p className="text-xs text-[#FF5B3A]">Passwords don't match</p>}>
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" disabled={loading || !strong || pass !== confirm} className="mt-7!">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account</> : "Create free account"}
        </PrimaryButton>
      </form>
      <p className="mt-6 text-sm" style={{ color: "rgba(244,241,234,.6)" }}>
        Already have an account? <Link to={fromInvite ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth"} className="font-medium hover:underline" style={{ color: MINT }}>Log in</Link>
      </p>
      <p className="mt-8 text-xs" style={{ color: "rgba(244,241,234,.4)" }}>
        By creating an account, you agree to the <Link to="/terms" className="underline underline-offset-2">Terms of Service</Link> and <Link to="/privacy" className="underline underline-offset-2">Privacy Policy</Link>.
      </p>
    </div>
  );
};

/* ---------- respostas do MaisCtrl (calculadas só com o que a pessoa respondeu + pesquisas citadas) ---------- */

const Two = ({ children, side }: { children: ReactNode; side: ReactNode }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
    <div>{children}</div>
    <div className="lg:sticky lg:top-28 lg:self-start lg:pt-24">{side}</div>
  </div>
);

const digitalTotal = (subs: PickedSub[]) => subs.filter((s) => !NON_DIGITAL.has(s.name)).reduce((t, s) => t + s.value, 0);
const year = (v: number) => brl(v * 12);

const FocusReply = ({ a }: { a: OnboardingAnswers }) => {
  if (!a.focus) return <Coach id="focus-0" text="Pick an option. I'll tell you what usually happens to people in the same spot." />;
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
    return <Coach autoScroll={false} id="limit" text={<>The free plan holds up to <b>{FREE_LIMIT} subscriptions</b>. Remove one to swap it, or add the rest later with Premium.</>} />;
  }
  if (!subs.length) return <Coach id="subs-0" text="Keep picking what you pay for. I'll add it up here as you go." />;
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
  if (!a.remindDays) return <Coach id="rem-0" text="Think about it this way: how much time do you need to decide whether to cancel before it renews?" />;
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
    <Q kicker="5 of 8" title="About how much comes in each month?" sub="Take-home pay, after deductions. It only helps set up your dashboard. You can skip this if you prefer." />
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {INCOME.map((x) => (
        <Option key={x.id} selected={value === x.id} onClick={() => onPick(x.id)} icon={<Banknote className="h-5 w-5" />} title={x.label} compact />
      ))}
    </div>
  </>
);

const InvestStep = ({ value, onPick }: { value: Invest | null; onPick: (v: Invest) => void }) => (
  <>
    <Q kicker="6 of 8" title="Do you usually save or invest money?" />
    <div className="grid gap-3">
      <Option selected={value === "regular"} onClick={() => onPick("regular")} icon={<Landmark className="h-5 w-5" />} title="Yes, every month" />
      <Option selected={value === "asvezes"} onClick={() => onPick("asvezes")} icon={<Repeat className="h-5 w-5" />} title="Às vezes, quando sobra" />
      <Option selected={value === "quero"} onClick={() => onPick("quero")} icon={<ArrowRight className="h-5 w-5" />} title="Not yet, but I want to start" />
      <Option selected={value === "nao"} onClick={() => onPick("nao")} icon={<Minus className="h-5 w-5" />} title="No, not right now" />
    </div>
  </>
);

const IncomeMoment = ({ a }: { a: OnboardingAnswers }) => {
  const mid = incomeMid(a.income);
  const subs = a.subs.reduce((t, s) => t + s.value, 0);
  if (!mid) {
    return <Moment kicker="That's fine" title="Income is optional.">
      <p>Without it, the dashboard shows what goes out. When you want to compare it with what comes in, just fill it in on the Planner.</p>
    </Moment>;
  }
  const pct = subs ? Math.round((subs / mid) * 100) : 0;
  const ofWants = subs ? Math.round((subs / (mid * 0.5)) * 100) : 0;
  return (
    <Moment kicker="Your budget" title={subs
      ? <>Your subscriptions take <span style={{ color: pct >= 10 ? CORAL : MINT }}>{pct}%</span> of what comes in each month.</>
      : <>With that income, your month looks like this.</>}>
      <p>
        Pela regra 50/30/20, que o painel usa como ponto de partida, metade vai pro essencial, 30% pros desejos e 20% pra guardar.
        {subs > 0 && <> No painel, as assinaturas contam como gasto fixo, junto com o essencial, e já ocupam <b style={{ color: PAPER }}>{ofWants}%</b> dessa parte.</>}
      </p>
      <BudgetBars income={mid} subs={subs} />
      <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Calculated from the middle of the range you picked. In the dashboard you can enter the exact amount.</p>
    </Moment>
  );
};

const InvestMoment = ({ a }: { a: OnboardingAnswers }) => {
  const mid = incomeMid(a.income);
  const cheapest = [...a.subs].sort((x, y) => x.value - y.value)[0];
  if (a.invest === "regular") {
    return <Moment kicker="Saving" title="You already save every month.">
      <p>The dashboard Planner starts with a 50/30/20 split and shows how much of your fixed costs fits in the needs bucket.</p>
      {mid && <p>With the 50/30/20 rule, the saving share of your income would be about <b style={{ color: MINT }}>{brl(mid * 0.2)}</b> a month.</p>}
    </Moment>;
  }
  if (a.invest === "asvezes") {
    return <Moment kicker="Saving" title="Your Planner already sets aside a saving share.">
      {mid ? <>
        <p>With your income, the 20% for saving would be about <b style={{ color: MINT }}>{brl(mid * 0.2)}</b> a month. Keeping that up, in a year:</p>
        <SavingsGrow monthly={mid * 0.2} />
        <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Só o valor guardado, sem contar rendimento. Não é recomendação de investimento.</p>
      </> : <p>Whenever you want, enter your income in the Planner and it will set aside 20% for saving.</p>}
    </Moment>;
  }
  if (a.invest === "nao") {
    return <Moment kicker="Sem pressa" title="Primeiro, saber pra onde vai o dinheiro.">
      <p>Getting your bills in order comes first. The dashboard shows everything that goes out each month, and the Planner shows how much of it is fixed.</p>
    </Moment>;
  }
  // quero começar
  const base = cheapest?.value ?? 30;
  return (
    <Moment kicker="You can start small" title={cheapest
      ? <>If you save what <span style={{ color: MINT }}>{cheapest.name}</span> costs every month, that's {brl(base * 12)} in a year.</>
      : <>Saving {brl(base)} a month, that's {brl(base * 12)} in a year.</>}>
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
    ? <>Right now you pay for everything yourself. <span style={{ color: MINT }}>It doesn't have to stay that way.</span></>
    : a.sharing === "casal"
      ? <>Pra quem divide a casa, tem o <span style={{ color: MINT }}>+Couple</span>.</>
      : <>To split with friends and family, there's <span style={{ color: MINT }}>+Share</span>.</>;
  return (
    <Moment kicker="Dividir" title={title}>
      <div className="flex flex-col gap-3 sm:flex-row">
        {card(a.sharing === "casal", <Heart className="h-4 w-4" />, "+Couple", "One shared space for household bills. Each person sees what they paid and what is still owed.")}
        {card(a.sharing === "grupo", <Users className="h-4 w-4" />, "+Share", "Divide uma assinatura e mostra quem já mandou o Pix da parte dele.")}
      </div>
      {top && (
        <>
          <p>Example with your <b style={{ color: PAPER }}>{top.name}</b>: split between {people}, your share drops to <b style={{ color: MINT }}>{brl(top.value / people)}</b>.</p>
          <SplitBars price={top.value} people={people} />
          <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Family plans usually cost more than individual ones, and each service has its own rules about who can share.</p>
        </>
      )}
    </Moment>
  );
};

export default Onboarding;
