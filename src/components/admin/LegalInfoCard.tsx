import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EMPTY_LEGAL, LEGAL_KEY, readLegal, type LegalInfo } from "@/hooks/useLegalInfo";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const FIELDS: { key: keyof LegalInfo; label: string; hint: string }[] = [
  { key: "name", label: "Nome completo ou razão social", hint: "Quem responde pelo +Ctrl." },
  { key: "document", label: "CPF ou CNPJ", hint: "Escreva como deve aparecer, por exemplo: CNPJ 00.000.000/0001-00." },
  { key: "address", label: "Endereço", hint: "A lei pede um endereço físico para quem vende pela internet." },
  { key: "email", label: "E-mail de privacidade", hint: "Alguém precisa ler e responder. Vazio, vale o e-mail de suporte." },
  { key: "ai", label: "Empresa de IA da Ctrl AI", hint: "O nome de quem recebe as perguntas." },
];

/** Dados que os Termos e as políticas mostram. Ficam no banco, não no código. */
export const LegalInfoCard = () => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState<LegalInfo>(EMPTY_LEGAL);
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ["legal-info", "edit"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key, value").eq("key", LEGAL_KEY);
      if (error) throw error;
      return readLegal(data);
    },
  });
  useEffect(() => { if (data) setForm(data); }, [data]);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_settings").upsert({ key: LEGAL_KEY, value: form, updated_at: new Date().toISOString() }, { onConflict: "key" });
    setBusy(false);
    if (error) return toast({ title: "Não deu para salvar", description: error.message, variant: "destructive" });
    void qc.invalidateQueries({ queryKey: ["legal-info"] });
    toast({ title: "Dados legais salvos", description: "Já aparecem nos Termos e nas políticas." });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dados legais</CardTitle>
        <CardDescription>Aparecem para todo mundo nos Termos, na Privacidade e na Política de Cookies.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={`legal-${f.key}`}>{f.label}</Label>
            <Input id={`legal-${f.key}`} maxLength={200} disabled={!data} value={form[f.key]} onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))} />
            <p className="text-sm text-muted-foreground">{f.hint}</p>
          </div>
        ))}
        <Button disabled={!data || busy} onClick={save}>{busy ? "Salvando..." : "Salvar"}</Button>
      </CardContent>
    </Card>
  );
};
