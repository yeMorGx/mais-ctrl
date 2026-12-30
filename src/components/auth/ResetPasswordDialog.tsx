import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { serif } from "@/components/story/chapters";
import { Field, PasswordInput, PrimaryButton, TextButton, TextInput } from "./AuthShell";
import { passwordStrength } from "./password";

type Step = "email" | "code" | "password";

const COPY: Record<Step, string> = {
  email: "Digite o e-mail da sua conta. Vamos mandar um código de 6 números.",
  code: "Digite o código que chegou no seu e-mail. Ele vale por 10 minutos.",
  password: "Escolha a nova senha.",
};

/** Recuperação de senha em 3 passos (e-mail, código, nova senha). Mesma lógica de antes, visual novo. */
export const ResetPasswordDialog = ({ open, onOpenChange, initialEmail = "" }: { open: boolean; onOpenChange: (v: boolean) => void; initialEmail?: string }) => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (open && initialEmail) setEmail(initialEmail); }, [open, initialEmail]);

  const reset = () => { setStep("email"); setCode(""); setPass(""); setConfirm(""); };

  const sendCode = async () => {
    if (!email) return toast.error("Digite seu e-mail");
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("send-reset-code", { body: { email } });
      if (error) throw error;
      toast.success("Código enviado para o seu e-mail");
      setCode("");
      setStep("code");
    } catch (e) {
      console.error("Error sending reset code:", e);
      toast.error("Não deu pra enviar o código. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (passwordStrength(pass).strength < 80) return toast.error("A senha ainda está fraca");
    if (pass !== confirm) return toast.error("As senhas não são iguais");
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("verify-reset-code", { body: { email, code, newPassword: pass } });
      if (error) throw error;
      toast.success("Senha trocada. Já pode entrar.");
      reset();
      onOpenChange(false);
    } catch (e) {
      console.error("Error resetting password:", e);
      toast.error(e instanceof Error ? e.message : "Não deu pra trocar a senha");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="rounded-3xl border-white/10 bg-[#0B100E] p-8 text-[#F4F1EA] sm:max-w-[420px] [&>button]:text-white/50">
        <DialogHeader className="text-left">
          <DialogTitle className="text-3xl font-normal" style={serif}>Recuperar senha</DialogTitle>
          <DialogDescription className="text-white/55">{COPY[step]}</DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex gap-1.5">
          {(["email", "code", "password"] as Step[]).map((s, i) => (
            <span key={s} className="h-1 flex-1 rounded-full transition-colors"
              style={{ background: i <= ["email", "code", "password"].indexOf(step) ? "#1FD18A" : "rgba(244,241,234,.1)" }} />
          ))}
        </div>

        <div className="mt-4 space-y-5">
          {step === "email" && (
            <>
              <Field label="E-mail" htmlFor="reset-email">
                <TextInput id="reset-email" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <PrimaryButton onClick={sendCode} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}Enviar código</PrimaryButton>
            </>
          )}

          {step === "code" && (
            <>
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={code} onChange={setCode}>
                  <InputOTPGroup className="gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <InputOTPSlot key={i} index={i} className="h-14 w-[min(2.75rem,11.5vw)] rounded-xl border border-white/10 bg-white/4 text-xl first:rounded-xl last:rounded-xl" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <PrimaryButton onClick={() => setStep("password")} disabled={code.length !== 6}>Continuar</PrimaryButton>
              <div className="flex justify-between">
                <TextButton onClick={() => setStep("email")}>Trocar e-mail</TextButton>
                <TextButton onClick={sendCode} disabled={loading}>Reenviar código</TextButton>
              </div>
            </>
          )}

          {step === "password" && (
            <>
              <Field label="Nova senha" htmlFor="new-password" hint={pass && <StrengthHint value={pass} />}>
                <PasswordInput id="new-password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={pass} onChange={(e) => setPass(e.target.value)} />
              </Field>
              <Field label="Repita a nova senha" htmlFor="confirm-new-password"
                hint={confirm && pass !== confirm && <p className="text-xs text-[#FF5B3A]">As senhas não são iguais</p>}>
                <PasswordInput id="confirm-new-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
              <PrimaryButton onClick={save} disabled={loading || pass.length < 8 || pass !== confirm}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}Salvar nova senha</PrimaryButton>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const StrengthHint = ({ value }: { value: string }) => {
  const { strength, checks } = passwordStrength(value);
  const color = strength >= 80 ? "#1FD18A" : strength >= 60 ? "#FFB547" : "#FF5B3A";
  const items: [boolean, string][] = [
    [checks.length, "8 caracteres"], [checks.uppercase, "maiúscula"], [checks.lowercase, "minúscula"], [checks.number, "número"], [checks.special, "símbolo"],
  ];
  return (
    <div className="space-y-2 pt-1">
      <div className="flex gap-1">
        {[20, 40, 60, 80, 100].map((s) => (
          <span key={s} className="h-1 flex-1 rounded-full transition-colors" style={{ background: strength >= s ? color : "rgba(244,241,234,.1)" }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map(([ok, t]) => (
          <span key={t} className="rounded-full px-2 py-0.5 text-[11px] transition-colors"
            style={{ background: ok ? "rgba(31,209,138,.12)" : "rgba(244,241,234,.05)", color: ok ? "#1FD18A" : "rgba(244,241,234,.45)" }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
};
