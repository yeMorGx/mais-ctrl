import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { AuthShell, Field, PasswordInput, PrimaryButton, TextInput, safeRedirect } from "@/components/auth/AuthShell";
import { StrengthHint } from "@/components/auth/ResetPasswordDialog";
import { passwordStrength } from "@/components/auth/password";
import { MINT } from "@/components/story/chapters";

/** Criar conta (provisório até o onboarding ficar pronto). Mesma lógica do antigo "Criar conta" do /auth. */
const SignUp = () => {
  const { signUp, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const strong = passwordStrength(pass).strength >= 80;

  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
  }, [user, navigate, redirect]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!strong) return toast.error("A senha ainda está fraca");
    if (pass !== confirm) return toast.error("As senhas não são iguais");
    const data = new FormData(e.currentTarget);
    setLoading(true);
    await signUp(data.get("email") as string, pass, data.get("name") as string, redirect);
    setLoading(false);
  };

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Grátis até 5 assinaturas. Sem cartão de crédito."
      footer={<>Já tem conta? <Link to={params.get("redirect") ? `/auth?redirect=${encodeURIComponent(redirect)}` : "/auth"} className="font-medium hover:underline" style={{ color: MINT }}>Entrar</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Nome" htmlFor="name">
          <TextInput id="name" name="name" autoComplete="name" placeholder="Como você se chama" required autoFocus />
        </Field>
        <Field label="E-mail" htmlFor="email">
          <TextInput id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" required />
        </Field>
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
    </AuthShell>
  );
};

export default SignUp;
