import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import { isUnconfirmed, resendConfirmation } from "@/components/auth/resendConfirmation";
import { useAuth } from "@/hooks/useAuth";
import { AuthShell, Field, PasswordInput, PrimaryButton, TextButton, TextInput, safeRedirect } from "@/components/auth/AuthShell";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { ResetPasswordDialog } from "@/components/auth/ResetPasswordDialog";
import { MINT } from "@/components/story/chapters";

/** Entrar. E-mail e senha, ou Google e Apple; criar conta fica em /comecar. */
const Auth = () => {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<false | "wrong" | "unconfirmed">(false);
  const [resent, setResent] = useState<"idle" | "sending" | "sent" | "fail">("idle");
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
  }, [user, navigate, redirect]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(false);
    const password = new FormData(e.currentTarget).get("password") as string;
    const result = await signIn(email, password);
    if (result.error) setError(isUnconfirmed(result.error) ? "unconfirmed" : "wrong");
    setResent("idle");
    setLoading(false);
  };

  return (
    <AuthShell
      title="Entrar"
      subtitle="Acesse seu painel do +Ctrl."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to={`/comecar${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`} className="inline-flex items-center gap-1 font-medium hover:underline" style={{ color: MINT }}>
            Começar grátis <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </>
      }
    >
      <div className="mb-5"><SocialButtons redirect={redirect} /></div>
      <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
        <Field label="E-mail" htmlFor="email">
          <TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required autoFocus
            value={email} onChange={(e) => { setEmail(e.target.value); setError(false); }} />
        </Field>

        <Field label="Senha" htmlFor="password" aside={<TextButton onClick={() => setForgot(true)}>Esqueci a senha</TextButton>}>
          <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Sua senha" required onChange={() => setError(false)} />
        </Field>

        {error === "unconfirmed" && (
          <div role="alert" className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(31,209,138,.35)", background: "rgba(31,209,138,.08)", color: "#BFF3DC" }}>
            <p className="flex items-center gap-2 font-semibold"><MailCheck className="h-4 w-4" /> Confirme seu e-mail pra entrar</p>
            <p className="mt-1">Mandamos um link pra <b>{email}</b> quando você criou a conta. Abra o e-mail (olhe também o spam) e toque em confirmar.</p>
            <button type="button" disabled={resent === "sending" || resent === "sent"}
              onClick={async () => { setResent("sending"); setResent((await resendConfirmation(email, redirect)) ? "fail" : "sent"); }}
              className="mt-2 font-medium underline underline-offset-2 disabled:no-underline disabled:opacity-70">
              {resent === "sent" ? "Link enviado de novo" : resent === "sending" ? "Enviando..." : resent === "fail" ? "Não deu pra enviar agora. Tentar de novo" : "Reenviar o link"}
            </button>
          </div>
        )}
        {error === "wrong" && (
          <p role="alert" className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(255,91,58,.35)", background: "rgba(255,91,58,.08)", color: "#FFB4A3" }}>
            E-mail ou senha incorretos. Confira e tente de novo, ou{" "}
            <button type="button" onClick={() => setForgot(true)} className="font-medium underline underline-offset-2">recupere a senha</button>.
          </p>
        )}

        <PrimaryButton type="submit" disabled={loading} className="mt-7!">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Entrando</> : "Entrar"}
        </PrimaryButton>
      </form>

      <ResetPasswordDialog open={forgot} onOpenChange={setForgot} initialEmail={email} />
    </AuthShell>
  );
};

export default Auth;
