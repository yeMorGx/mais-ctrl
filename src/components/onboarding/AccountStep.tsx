import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Mail, MailCheck } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Field, PasswordInput, PrimaryButton, TextButton, TextInput } from "@/components/auth/AuthShell";
import { passwordStrength } from "@/components/auth/password";
import { resendConfirmation } from "@/components/auth/resendConfirmation";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { INK, MINT, serif } from "@/components/story/chapters";
import { supabase } from "@/integrations/supabase/client";
import { measure } from "@/lib/measure";
import { firstName, startPasswordStep } from "@/lib/signup";
import { PENDING_KEY, type OnboardingAnswers } from "./data";

const soft = { color: "rgba(244,241,234,.6)" };
const Head = ({ kicker, title, sub }: { kicker?: string; title: string; sub: ReactNode }) => (
  <div className="mb-8">
    {kicker && <p className="mb-3 text-xs uppercase tracking-[0.22em]" style={{ color: MINT }}>{kicker}</p>}
    <h1 className="break-words text-[2.2rem] leading-[1.02] tracking-[-0.02em] sm:text-[3rem]" style={serif}>{title}</h1>
    <p className="mt-3 break-words text-[15px]" style={soft}>{sub}</p>
  </div>
);

const RULES: [keyof ReturnType<typeof passwordStrength>["checks"], string][] = [["length", "8 caracteres"], ["uppercase", "maiúscula"], ["lowercase", "minúscula"], ["number", "número"], ["special", "símbolo"]];

/** Senha e repetição, com a mesma régua do resto do site. */
const PasswordForm = ({ email, button, busy, error, onSubmit }: { email: string; button: string; busy: boolean; error: string | null; onSubmit: (password: string) => void }) => {
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const { strength, checks } = passwordStrength(pass);
  // O tamanho mínimo não se troca por outro critério: o servidor recusa menos de 8.
  const strong = checks.length && strength >= 80;
  const submit = (e: FormEvent) => { e.preventDefault(); if (strong && pass === again && !busy) onSubmit(pass); };
  return (
    <form onSubmit={submit} className="space-y-5">
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field label="Senha" htmlFor="password">
        <PasswordInput id="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} aria-describedby="password-rules" />
      </Field>
      <div id="password-rules" className="space-y-2.5">
        <div className="flex gap-1.5" aria-hidden>{RULES.map(([k], i) => <span key={k} className="h-1 flex-1 rounded-full transition-colors" style={{ background: i < strength / 20 ? (strong ? MINT : "#F2C063") : "rgba(244,241,234,.12)" }} />)}</div>
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs">
          {RULES.map(([k, text]) => <li key={k} className="flex items-center gap-1" style={{ color: checks[k] ? MINT : "rgba(244,241,234,.5)" }}><Check className="h-3 w-3" strokeWidth={3} style={{ opacity: checks[k] ? 1 : 0.3 }} />{text}</li>)}
        </ul>
      </div>
      <Field label="Repita a senha" htmlFor="confirm" hint={again && pass !== again && <p className="text-xs text-[#FFB4A3]">As senhas não são iguais</p>}>
        <PasswordInput id="confirm" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
      </Field>
      {error && <p role="alert" className="text-sm text-[#FFB4A3]">{error}</p>}
      <PrimaryButton type="submit" disabled={busy || !strong || pass !== again}>{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Só um instante</> : button}</PrimaryButton>
    </form>
  );
};

type SignUp = (email: string, password: string, name: string, next?: string, extra?: Record<string, unknown>) => Promise<unknown>;

/** Fim do cadastro: Google, Apple ou e-mail. Com e-mail, a senha vem na tela seguinte. */
export const AccountStep = ({ photo, name, a, redirect, signUp, fromInvite, onCreated }: { photo: string | null; name: string; a: OnboardingAnswers; redirect: string; fromInvite: boolean; onCreated: () => void; signUp: SignUp }) => {
  const [stage, setStage] = useState<"choose" | "email" | "password" | "sent">("choose");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState<"idle" | "sending" | "sent" | "fail">("idle");
  const login = fromInvite ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth";
  // Guarda as respostas; o painel importa assim que a conta entrar, mesmo depois de confirmar o e-mail.
  const keep = (address: string) => { if (!fromInvite) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...a, email: address })); };

  const create = async (password: string) => {
    keep(email);
    setBusy(true);
    // Renda e investimento não vão para o perfil de login (que viaja no token): vão para user_dashboard_prefs depois de entrar.
    const { subs: _subs, income: _income, invest: _invest, ...answers } = a;
    const res = (await signUp(email, password, name.trim(), redirect, fromInvite ? {} : { onboarding: { ...answers, subs: a.subs.map((x) => x.name), at: new Date().toISOString() } })) as { error?: unknown; needsConfirmation?: boolean } | undefined;
    setBusy(false);
    if (res?.error) return;
    measure("signup");
    onCreated();
    if (res?.needsConfirmation) setStage("sent");
  };

  const back = (to: "choose" | "email") => <TextButton onClick={() => setStage(to)} className="mb-6 inline-flex min-h-11 items-center gap-1.5"><ArrowLeft className="h-4 w-4" /> {to === "choose" ? "Outras formas de entrar" : "Trocar o e-mail"}</TextButton>;

  if (stage === "sent") return (
    <div className="mx-auto w-full max-w-[420px]">
      <span className="mb-6 grid h-14 w-14 place-items-center rounded-2xl" style={{ background: MINT, color: INK }}><MailCheck className="h-7 w-7" /></span>
      <Head kicker="Falta um passo" title="Confirme seu e-mail" sub={`Mandamos um link pra ${email}. Abra o e-mail e toque em confirmar. Depois é só entrar, e o seu painel já vai estar montado.`} />
      <p className="text-sm" style={soft}>Não chegou? Olhe a caixa de spam ou promoções.</p>
      <div className="mt-6 flex flex-col gap-3">
        <Link to={login} className="inline-flex items-center justify-center rounded-full px-6 py-3.5 font-semibold" style={{ background: MINT, color: INK }}>Já confirmei, entrar</Link>
        <button type="button" disabled={resent === "sending" || resent === "sent"} onClick={async () => { setResent("sending"); setResent((await resendConfirmation(email, redirect)) ? "fail" : "sent"); }}
          className="rounded-full border px-6 py-3.5 text-sm disabled:opacity-60" style={{ borderColor: "rgba(244,241,234,.2)" }}>
          {resent === "sent" ? "Link enviado de novo" : resent === "sending" ? "Enviando..." : resent === "fail" ? "Não deu pra enviar. Tentar de novo" : "Reenviar o link"}
        </button>
      </div>
    </div>
  );

  if (stage === "password") return (
    <div className="mx-auto w-full max-w-[420px]">
      {back("email")}
      <Head title="Agora digite sua senha." sub={`Para a conta ${email}.`} />
      <PasswordForm email={email} button="Criar conta grátis" busy={busy} error={null} onSubmit={(p) => void create(p)} />
    </div>
  );

  if (stage === "email") return (
    <div className="mx-auto w-full max-w-[420px]">
      {back("choose")}
      <Head title="Qual é o seu e-mail?" sub="É com ele que você entra e recebe os avisos." />
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); setEmail(email.trim()); setStage("password"); }}>
        <Field label="E-mail" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <PrimaryButton type="submit" disabled={!email.trim()}>Continuar</PrimaryButton>
      </form>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[420px]">
      {photo && <img src={photo} alt="Sua foto" className="mb-6 h-16 w-16 rounded-full object-cover ring-2 ring-offset-4" style={{ "--tw-ring-color": MINT, "--tw-ring-offset-color": INK } as CSSProperties} />}
      <Head kicker={fromInvite ? "Convite" : "Último passo"} title={`Agora só falta a conta, ${firstName(name)}.`} sub={fromInvite ? "Crie a conta pra aceitar o convite." : "Pra salvar o seu painel. Grátis, sem cartão de crédito."} />
      <SocialButtons signup redirect={redirect} onStart={() => { keep(""); startPasswordStep({ redirect, name: name.trim() }); }} />
      <button type="button" onClick={() => setStage("email")} className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 font-semibold transition hover:brightness-110" style={{ background: MINT, color: INK }}><Mail className="h-4 w-4" /> Continuar com e-mail</button>
      <p className="mt-6 text-sm" style={soft}>Já tem conta? <Link to={login} className="font-medium hover:underline" style={{ color: MINT }}>Entrar</Link></p>
      <p className="mt-8 text-xs" style={{ color: "rgba(244,241,234,.5)" }}>
        Ao criar a conta, você confirma que tem 18 anos ou mais e concorda com os <Link to="/terms" className="underline underline-offset-2">Termos de Serviço</Link> e a <Link to="/privacy" className="underline underline-offset-2">Política de Privacidade</Link>.
      </p>
    </div>
  );
};

/** A conta já nasceu pelo Google ou pela Apple: a pessoa escolhe a senha para também entrar por e-mail. */
export const ChoosePassword = ({ user, name, photo, onDone }: { user: User; name: string; photo?: string | null; onDone: () => void }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const google = (user.app_metadata.providers as string[] | undefined)?.includes("google");
  const who = name || (user.user_metadata.full_name as string | undefined) || "";

  const save = async (password: string) => {
    setBusy(true); setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setBusy(false);
      if (error.code === "weak_password") return setError("Senha fácil de adivinhar. Escolha outra.");
      setFailed(true);
      return setError("Não deu para salvar a senha agora. Tente de novo.");
    }
    // O nome que a pessoa digitou vale mais que o da conta do Google.
    if (name) {
      const { error: nameError } = await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
      if (nameError) console.warn("profiles.full_name:", nameError.message);
    }
    toast.success("Senha criada");
    onDone();
  };

  return (
    <div className="mx-auto w-full max-w-[420px]">
      {photo
        ? <img src={photo} alt="Sua foto" className="mb-6 h-16 w-16 rounded-full object-cover ring-2 ring-offset-4" style={{ "--tw-ring-color": MINT, "--tw-ring-offset-color": INK } as CSSProperties} />
        : <span className="mb-6 grid h-14 w-14 place-items-center rounded-2xl" style={{ background: MINT, color: INK }}><Check className="h-7 w-7" strokeWidth={2.6} /></span>}
      <Head title={who ? `Deu certo, ${firstName(who)}. Agora crie sua senha.` : "Deu certo. Agora crie sua senha."} sub={google ? `Com ela você também entra pelo e-mail ${user.email}, sem depender do Google.` : `Com ela você também entra pelo e-mail ${user.email}, sem depender da Apple.`} />
      <PasswordForm email={user.email ?? ""} button="Salvar e abrir meu painel" busy={busy} error={error} onSubmit={(p) => void save(p)} />
      {/* Erro do servidor não pode prender a pessoa aqui: a conta dela já existe. */}
      {failed && <TextButton onClick={onDone} className="mt-4 min-h-11 w-full">Criar a senha depois, nas Configurações</TextButton>}
    </div>
  );
};
