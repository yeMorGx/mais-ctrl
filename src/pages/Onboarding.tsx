import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Banknote, Check, CreditCard, FileText, HandCoins, Heart, Landmark, LayoutGrid, Loader2, Minus, Plus, Receipt, Repeat, User, Users, X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/Logo";
import { BrandBadge } from "@/components/story/brands";
import { CORAL, DEEP, INK, MINT, PAPER, brl, sans, serif } from "@/components/story/chapters";
import { Field, PasswordInput, PrimaryButton, TextInput, safeRedirect } from "@/components/auth/AuthShell";
import { StrengthHint } from "@/components/auth/ResetPasswordDialog";
import { passwordStrength } from "@/components/auth/password";
import {
  CATALOG, FREE_LIMIT, PENDING_KEY, nextDate, type Focus, type OnboardingAnswers, type Payment, type PickedSub, type Sharing,
} from "@/components/onboarding/data";

const STEPS = ["intro", "focus", "subs", "adjust", "payment", "sharing", "remind", "result", "account"] as const;
type Step = (typeof STEPS)[number];

const today = new Date().getDate();

/** "Começar grátis": perguntas uma por tela e, no fim, a conta já nasce com o painel montado. */
const Onboarding = () => {
  const { signUp, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const fromInvite = !!params.get("redirect");

  const [i, setI] = useState(fromInvite ? STEPS.indexOf("account") : 0);
  const [dir, setDir] = useState(1);
  const [a, setA] = useState<OnboardingAnswers>({ focus: null, subs: [], payment: null, sharing: null, remindDays: null });
  const step: Step = STEPS[i];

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
    sharing: !!a.sharing,
    remind: !!a.remindDays,
    result: true,
    account: false,
  };

  // Enter avança
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || step === "account" || !canGo[step]) return;
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const progress = i / (STEPS.length - 1);

  return (
    <div className="flex min-h-[100svh] flex-col" style={{ background: INK, color: PAPER, ...sans }}>
      {/* topo: voltar, progresso, sair */}
      <header className="sticky top-0 z-20 px-4 pt-4 sm:px-8 sm:pt-6" style={{ background: INK }}>
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          {i > 0 && !(fromInvite && step === "account") ? (
            <button onClick={back} aria-label="Voltar" className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>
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
            className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-36 pt-10 sm:px-8 sm:pt-14"
          >
            {step === "intro" && <Intro />}
            {step === "focus" && <FocusStep value={a.focus} onPick={(focus) => setA({ ...a, focus })} />}
            {step === "subs" && <SubsStep subs={a.subs} onChange={(subs) => setA({ ...a, subs })} />}
            {step === "adjust" && <AdjustStep subs={a.subs} onChange={(subs) => setA({ ...a, subs })} />}
            {step === "payment" && <PaymentStep value={a.payment} onPick={(payment) => setA({ ...a, payment })} />}
            {step === "sharing" && <SharingStep value={a.sharing} onPick={(sharing) => setA({ ...a, sharing })} />}
            {step === "remind" && <RemindStep value={a.remindDays} onPick={(remindDays) => setA({ ...a, remindDays })} />}
            {step === "result" && <Result a={a} />}
            {step === "account" && <Account a={a} redirect={redirect} signUp={signUp} fromInvite={fromInvite} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* rodapé fixo com o botão de continuar */}
      {step !== "account" && (
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t px-5 py-4 sm:px-8 sm:py-5" style={{ background: "rgba(11,16,14,.92)", borderColor: "rgba(244,241,234,.08)", backdropFilter: "blur(12px)" }}>
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <p className="hidden text-sm sm:block" style={{ color: "rgba(244,241,234,.45)" }}>
              {step === "subs" ? (a.subs.length ? `${a.subs.length} de ${FREE_LIMIT} no plano grátis` : "Pode pular se preferir cadastrar depois") : step === "intro" ? "Leva cerca de 1 minuto" : "Enter também avança"}
            </p>
            <button
              onClick={next}
              disabled={!canGo[step]}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-8 text-[15px] font-semibold transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35 sm:w-auto sm:min-w-[200px]"
              style={{ background: MINT, color: INK }}
            >
              {step === "intro" ? "Começar" : step === "subs" && a.subs.length === 0 ? "Pular" : step === "result" ? "Criar minha conta" : "Continuar"}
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

const Option = ({ selected, onClick, icon, title, desc }: { selected: boolean; onClick: () => void; icon: ReactNode; title: string; desc?: string }) => (
  <motion.button
    type="button"
    onClick={onClick}
    whileTap={{ scale: 0.98 }}
    aria-pressed={selected}
    className="flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors sm:p-5"
    style={{
      borderColor: selected ? MINT : "rgba(244,241,234,.1)",
      background: selected ? "rgba(31,209,138,.08)" : "rgba(244,241,234,.03)",
      boxShadow: selected ? "none" : "0 3px 0 rgba(244,241,234,.06)",
    }}
  >
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: selected ? MINT : "rgba(244,241,234,.07)", color: selected ? INK : PAPER }}>{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[16px] font-semibold">{title}</span>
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
    <Q kicker="1 de 6" title="O que mais pesa no seu mês hoje?" sub="Assim a gente sabe por onde começar com você." />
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
  const toggle = (name: string, price: number) => {
    if (subs.some((s) => s.name === name)) return onChange(subs.filter((s) => s.name !== name));
    if (subs.length >= FREE_LIMIT) {
      setShake(name);
      setTimeout(() => setShake(null), 400);
      return toast(`O plano grátis guarda até ${FREE_LIMIT} assinaturas. Dá pra cadastrar mais no Premium.`);
    }
    // dias diferentes por padrão (5, 10, 15...), pra ninguém começar com tudo caindo no mesmo dia
    const used = new Set(subs.map((s) => s.day));
    const day = [5, 10, 15, 20, 25, 28].find((d) => !used.has(d)) ?? today;
    onChange([...subs, { name, value: price, day }]);
  };
  return (
    <>
      <Q kicker="2 de 6" title="Quais destas você paga?" sub={`Marque até ${FREE_LIMIT}. Os valores são sugestões e você ajusta no próximo passo.`} />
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
    </>
  );
};

const AdjustStep = ({ subs, onChange }: { subs: PickedSub[]; onChange: (s: PickedSub[]) => void }) => {
  const set = (name: string, patch: Partial<PickedSub>) => onChange(subs.map((s) => (s.name === name ? { ...s, ...patch } : s)));
  return (
    <>
      <Q kicker="3 de 6" title="Quanto e em que dia cada uma cobra?" sub="Se não lembrar agora, deixe como está. Dá pra mudar depois no painel." />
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
                onChange={(e) => set(s.name, { value: Number(e.target.value.replace(/\./g, "").replace(",", ".")) || 0 })}
                className="h-11 w-20 bg-transparent text-base tabular-nums outline-none"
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
    <Q kicker="4 de 6" title="Como você paga a maioria delas?" sub="Usamos isso pra somar o que cai na fatura do cartão." />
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
    <Q kicker="5 de 6" title="Você divide alguma conta com alguém?" />
    <div className="grid gap-3">
      <Option selected={value === "sozinho"} onClick={() => onPick("sozinho")} icon={<User className="h-5 w-5" />} title="Não, pago tudo sozinho" />
      <Option selected={value === "casal"} onClick={() => onPick("casal")} icon={<Heart className="h-5 w-5" />} title="Sim, com meu parceiro ou parceira" desc="O +Couple junta as contas da casa num espaço só" />
      <Option selected={value === "grupo"} onClick={() => onPick("grupo")} icon={<Users className="h-5 w-5" />} title="Sim, com amigos ou família" desc="O +Share divide a assinatura e mostra quem já pagou" />
    </div>
  </>
);

const RemindStep = ({ value, onPick }: { value: number | null; onPick: (v: number) => void }) => (
  <>
    <Q kicker="6 de 6" title="Quando quer ser avisado antes de uma cobrança?" sub="O aviso chega por e-mail. Você muda isso quando quiser." />
    <div className="grid gap-3 sm:grid-cols-3">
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
                Próxima cobrança: <b>{first.name}</b> em {fmt(first.date)}. Você será avisado {a.remindDays} dia{a.remindDays > 1 ? "s" : ""} antes.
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
  signUp: (email: string, password: string, name: string, next?: string) => Promise<unknown>;
}) => {
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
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
    await signUp(email, pass, data.get("name") as string, redirect);
    setLoading(false);
  };

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <Q kicker={fromInvite ? "Convite" : "Último passo"} title="Crie sua conta" sub={fromInvite ? "Crie a conta pra aceitar o convite." : "Pra salvar o seu painel. Grátis, sem cartão de crédito."} />
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Nome" htmlFor="name"><TextInput id="name" name="name" autoComplete="name" placeholder="Como você se chama" required autoFocus /></Field>
        <Field label="E-mail" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required /></Field>
        <Field label="Senha" htmlFor="password" hint={pass && <StrengthHint value={pass} />}>
          <PasswordInput id="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" required minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} />
        </Field>
        <Field label="Repita a senha" htmlFor="confirm" hint={confirm && pass !== confirm && <p className="text-xs text-[#FF5B3A]">As senhas não são iguais</p>}>
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" disabled={loading || !strong || pass !== confirm} className="!mt-7">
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

export default Onboarding;
