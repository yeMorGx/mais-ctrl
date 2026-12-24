import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Box, Panel } from "./parts";

export const SecurityPanel = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return setError("A senha precisa ter 8 caracteres ou mais.");
    if (next !== again) return setError("As duas senhas estão diferentes.");
    setError(null); setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) {
        const code = (error as { code?: string }).code;
        setError(code === "same_password" ? "Esta já é a sua senha. Escolha outra." : code === "weak_password" ? "Senha fácil de adivinhar. Escolha outra." : code === "reauthentication_needed" ? "Saia, entre de novo e troque a senha." : "Não deu para trocar a senha. Tente de novo.");
        return;
      }
      setNext(""); setAgain("");
      toast({ title: "Senha trocada" });
      // O aviso por e-mail é um extra: se falhar, a senha já foi trocada.
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle();
      await supabase.functions.invoke("send-notification", { body: { type: "password_changed", email: user!.email, name: profile?.full_name || "Cliente" } });
    } catch (e) { console.error(e); }
    finally { setBusy(false); }
  };

  return (
    <Panel title="Segurança">
      <Box>
        <form noValidate onSubmit={submit} className="space-y-4">
          <p className="text-[15px] font-medium">Trocar senha</p>
          <input type="text" autoComplete="username" value={user?.email ?? ""} readOnly hidden />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nova senha</Label>
              <Input id="new-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} aria-describedby="password-help" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="again-password">Repita a nova senha</Label>
              <Input id="again-password" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
            </div>
          </div>
          <p id="password-help" role={error ? "alert" : undefined} className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{error ?? "8 caracteres ou mais."}</p>
          <Button type="submit" className="rounded-full" disabled={busy || !next || !again}>{busy ? "Salvando..." : "Trocar senha"}</Button>
        </form>
      </Box>
    </Panel>
  );
};
