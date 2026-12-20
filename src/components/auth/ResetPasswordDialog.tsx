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
  email: "Enter your account email. We'll send you a 4-digit code.",
  code: "Enter the code we emailed you. It is valid for 10 minutes.",
  password: "Escolha a nova senha.",
};

/** Password reset in 3 steps (email, code, new password). */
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
    if (!email) return toast.error("Enter your email");
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("send-reset-code", { body: { email } });
      if (error) throw error;
      toast.success("Code sent to your email");
      setStep("code");
    } catch (e) {
      console.error("Error sending reset code:", e);
      toast.error("Couldn't send the code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (passwordStrength(pass).strength < 80) return toast.error("Password is still too weak");
    if (pass !== confirm) return toast.error("Passwords don't match");
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("verify-reset-code", { body: { email, code, newPassword: pass } });
      if (error) throw error;
      toast.success("Password changed. You can log in now.");
      reset();
      onOpenChange(false);
    } catch (e) {
      console.error("Error resetting password:", e);
      toast.error(e instanceof Error ? e.message : "Couldn't change the password");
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
              <Field label="Email" htmlFor="reset-email">
                <TextInput id="reset-email" type="email" autoComplete="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <PrimaryButton onClick={sendCode} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}Send code</PrimaryButton>
            </>
          )}

          {step === "code" && (
            <>
              <div className="flex justify-center">
                <InputOTP maxLength={4} value={code} onChange={setCode}>
                  <InputOTPGroup className="gap-2">
                    {[0, 1, 2, 3].map((i) => (
                      <InputOTPSlot key={i} index={i} className="h-14 w-14 rounded-xl border border-white/10 bg-white/4 text-xl first:rounded-xl last:rounded-xl" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <PrimaryButton onClick={() => setStep("password")} disabled={code.length !== 4}>Continue</PrimaryButton>
              <div className="flex justify-between">
                <TextButton onClick={() => setStep("email")}>Trocar e-mail</TextButton>
                <TextButton onClick={sendCode} disabled={loading}>Resend code</TextButton>
              </div>
            </>
          )}

          {step === "password" && (
            <>
              <Field label="New password" htmlFor="new-password" hint={pass && <StrengthHint value={pass} />}>
                <PasswordInput id="new-password" autoComplete="new-password" placeholder="At least 8 characters" value={pass} onChange={(e) => setPass(e.target.value)} />
              </Field>
              <Field label="Repita a nova senha" htmlFor="confirm-new-password"
                hint={confirm && pass !== confirm && <p className="text-xs text-[#FF5B3A]">Passwords don't match</p>}>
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
    [checks.length, "8 characters"], [checks.uppercase, "uppercase letter"], [checks.lowercase, "lowercase letter"], [checks.number, "number"], [checks.special, "symbol"],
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
