import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import { isUnconfirmed, resendConfirmation } from "@/components/auth/resendConfirmation";
import { useAuth } from "@/hooks/useAuth";
import { AuthShell, Field, PasswordInput, PrimaryButton, TextButton, TextInput, safeRedirect } from "@/components/auth/AuthShell";
import { ResetPasswordDialog } from "@/components/auth/ResetPasswordDialog";
import { MINT } from "@/components/story/chapters";

/** Log in. Email and password only; account creation lives at /comecar. */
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
      title="Log in"
      subtitle="Log in to your MaisCtrl dashboard."
      footer={
        <>
          No account yet?{" "}
          <Link to={`/comecar${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`} className="inline-flex items-center gap-1 font-medium hover:underline" style={{ color: MINT }}>
            Start free <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
        <Field label="Email" htmlFor="email">
          <TextInput id="email" name="email" type="email" autoComplete="email" placeholder="you@email.com" required autoFocus
            value={email} onChange={(e) => { setEmail(e.target.value); setError(false); }} />
        </Field>

        <Field label="Password" htmlFor="password" aside={<TextButton onClick={() => setForgot(true)}>Esqueci a senha</TextButton>}>
          <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Your password" required onChange={() => setError(false)} />
        </Field>

        {error === "unconfirmed" && (
          <div role="alert" className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "rgba(31,209,138,.35)", background: "rgba(31,209,138,.08)", color: "#BFF3DC" }}>
            <p className="flex items-center gap-2 font-semibold"><MailCheck className="h-4 w-4" /> Confirm your email to log in</p>
            <p className="mt-1">We sent a link to <b>{email}</b> when you created the account. Open the email (check your spam folder too) and tap confirm.</p>
            <button type="button" disabled={resent === "sending" || resent === "sent"}
              onClick={async () => { setResent("sending"); setResent((await resendConfirmation(email, redirect)) ? "fail" : "sent"); }}
              className="mt-2 font-medium underline underline-offset-2 disabled:no-underline disabled:opacity-70">
              {resent === "sent" ? "Link sent again" : resent === "sending" ? "Sending..." : resent === "fail" ? "Couldn't send right now. Try again" : "Resend the link"}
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
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Entrando</> : "Log in"}
        </PrimaryButton>
      </form>

      <ResetPasswordDialog open={forgot} onOpenChange={setForgot} initialEmail={email} />
    </AuthShell>
  );
};

export default Auth;
