import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wallet } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { IncomeDialog } from "@/components/income/IncomeDialog";
import { Salary } from "@/components/privacy/Salary";
import { useAuth } from "@/hooks/useAuth";
import { useIncome } from "@/hooks/useIncome";
import { useMonthlyIncome } from "@/hooks/useMonthlyIncome";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { usualTotal, WORK_LABEL } from "@/lib/income";
import { phoneOk } from "@/lib/phone";
import { Box, Panel, SettingRow } from "./parts";

const MAX = 5 * 1024 * 1024;

export const ProfilePanel = ({ isPremium }: { isPremium: boolean }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { prefs, save: savePrefs } = useNotificationPrefs();
  const { data: profile, isError } = useQuery({
    queryKey: ["profile", user?.id, "settings"], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name, avatar_url, phone_number").eq("id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const savedName = profile?.full_name ?? "", savedPhone = profile?.phone_number ?? prefs?.phone_number ?? "";
  useEffect(() => setName(savedName), [savedName]);
  useEffect(() => setPhone(savedPhone), [savedPhone]);
  const dirty = name.trim() !== savedName || phone !== savedPhone;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = { name: name.trim() ? undefined : "Escreva o seu nome.", phone: phone && !phoneOk(phone) ? "Confira o número: está faltando dígito." : undefined };
    setError(next);
    if (next.name || next.phone || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").update({ full_name: name.trim(), phone_number: phone || null }).eq("id", user.id);
      if (error) throw error;
      // Os avisos por SMS e WhatsApp saem para este mesmo número. Sem número, eles desligam.
      if (phone !== (prefs?.phone_number ?? "")) await savePrefs({ phone_number: phone || null, ...(phone ? {} : { sms_enabled: false, whatsapp_enabled: false }) });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: "Perfil salvo" });
    } catch {
      toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    } finally { setSaving(false); }
  };

  return (
    <Panel title="Perfil">
      <Box><Photo url={profile?.avatar_url ?? null} name={savedName || user?.email || ""} isPremium={isPremium} /></Box>
      <Box>
        {isError ? <p className="text-sm text-muted-foreground">Não deu para carregar agora.</p> : (
          <form noValidate onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Nome</Label>
                <Input id="settings-name" autoComplete="name" value={name} maxLength={100} disabled={!profile} aria-invalid={!!error.name} onChange={(e) => setName(e.target.value)} />
                {error.name && <p role="alert" className="text-sm text-destructive">{error.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-email">E-mail</Label>
                <Input id="settings-email" type="email" value={user?.email ?? ""} disabled />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-phone">Telefone</Label>
              <PhoneInput id="settings-phone" value={phone} onChange={setPhone} disabled={!profile} />
              {error.phone ? <p role="alert" className="text-sm text-destructive">{error.phone}</p>
                : <p className="text-sm text-muted-foreground">Usado só nos avisos por SMS e WhatsApp.</p>}
            </div>
            <Button type="submit" className="rounded-full" disabled={!profile || !dirty || saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </form>
        )}
      </Box>
      <Box><IncomeRow /></Box>
    </Panel>
  );
};

/** Usa o mesmo cadastro do card de renda da Visão geral. */
const IncomeRow = () => {
  const { setup, loading, failed, save } = useIncome();
  const [suggested] = useMonthlyIncome();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingRow icon={Wallet} label="Renda" hint={failed ? "Não deu para carregar agora." : loading ? "Carregando..." : !setup ? "Nenhuma renda cadastrada" : (
        <><Salary className="tabular-nums">{usualTotal(setup).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Salary> · {WORK_LABEL[setup.work]}</>
      )}>
        <Button variant="outline" size="sm" className="rounded-full" disabled={loading || failed} onClick={() => setOpen(true)}>{setup ? "Editar" : "Cadastrar"}</Button>
      </SettingRow>
      <IncomeDialog open={open} onClose={() => setOpen(false)} setup={setup} suggested={suggested} onSave={save} />
    </>
  );
};

const Photo = ({ url, name, isPremium }: { url: string | null; name: string; isPremium: boolean }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const types = ["image/jpeg", "image/png", "image/webp", ...(isPremium ? ["image/gif"] : [])];

  const upload = async (file?: File) => {
    if (!file || !user) return;
    const refuse = (title: string, description: string) => toast({ title, description, variant: "destructive" });
    if (!types.includes(file.type)) return refuse("Este arquivo não serve", isPremium ? "Use JPG, PNG, WEBP ou GIF." : "Use JPG, PNG ou WEBP. GIF é do Premium.");
    if (file.size > MAX) return refuse("Foto muito grande", "O limite é 5 MB.");
    setBusy(true);
    const avatars = supabase.storage.from("avatars");
    const path = `${user.id}/${user.id}-${Date.now()}.${file.type.split("/")[1]}`;
    try {
      const sent = await avatars.upload(path, file, { upsert: true });
      if (sent.error) throw sent.error;
      const { data: { publicUrl } } = avatars.getPublicUrl(path);
      const { data: check } = await supabase.functions.invoke("validate-image", { body: { imageUrl: publicUrl } });
      if (check && check.isAppropriate === false) {
        await avatars.remove([path]);
        return refuse("Foto não aceita", "Escolha outra foto.");
      }
      const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", user.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: "Foto salva" });
    } catch {
      refuse("Não deu para salvar a foto", "Confira a internet e tente de novo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-5">
      <Avatar className="h-20 w-20">
        <AvatarImage src={url ?? undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary/15 text-2xl font-semibold text-primary">{name.trim().charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="space-y-2">
        <input ref={input} type="file" accept={types.join(",")} className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        <Button variant="outline" size="sm" className="rounded-full" disabled={busy} onClick={() => input.current?.click()}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{busy ? "Enviando..." : "Trocar foto"}
        </Button>
        <p className="text-sm text-muted-foreground">{isPremium ? "JPG, PNG, WEBP ou GIF, até 5 MB." : "JPG, PNG ou WEBP, até 5 MB."}</p>
      </div>
    </div>
  );
};
