import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Gift, Link2, Loader2, Plus, Ban } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { createPremiumLink, premiumLinkUrl } from "@/lib/premiumLinkApi";
import { daysLabel } from "@/lib/premiumLink";

type Row = {
  id: string; code: string; label: string; days: number; expires_at: string | null; active: boolean;
  created_at: string; redeemed_by: string | null; redeemed_at: string | null;
};
type Db = { from: (t: string) => any };
const db = supabase as unknown as Db;

const statusOf = (r: Row) => {
  if (r.redeemed_at) return { text: "Usado", tone: "secondary" as const };
  if (!r.active) return { text: "Desativado", tone: "destructive" as const };
  if (r.expires_at && new Date(r.expires_at) < new Date()) return { text: "Vencido", tone: "secondary" as const };
  return { text: "Disponível", tone: "default" as const };
};

const PRESETS = [7, 30, 90, 365];

/** Links de +Premium: cada link vale para 1 pessoa e dá N dias de +Premium sem cobrança. */
export const AdminLinks = () => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [label, setLabel] = useState("");
  const [days, setDays] = useState(30);
  const [expires, setExpires] = useState("");

  const { data: rows = [], isLoading, error: loadError } = useQuery({
    retry: false,
    queryKey: ["admin-premium-links"],
    queryFn: async (): Promise<(Row & { redeemer?: string | null })[]> => {
      const { data, error } = await db.from("premium_links").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      const list = (data ?? []) as Row[];
      const ids = list.map((r) => r.redeemed_by).filter(Boolean) as string[];
      let names: Record<string, string> = {};
      if (ids.length) {
        const { data: ps } = await supabase.from("profiles").select("id, full_name, email").in("id", ids);
        names = Object.fromEntries((ps ?? []).map((p) => [p.id, p.full_name || p.email || ""]));
      }
      return list.map((r) => ({ ...r, redeemer: r.redeemed_by ? names[r.redeemed_by] ?? "Conta removida" : null }));
    },
  });

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(premiumLinkUrl(code));
      toast({ title: "Link copiado" });
    } catch {
      toast({ title: "Não consegui copiar", description: premiumLinkUrl(code), variant: "destructive" });
    }
  };

  const create = useMutation({
    mutationFn: () => createPremiumLink(label.trim(), days, expires ? new Date(`${expires}T23:59:59`).toISOString() : null),
    onSuccess: async (code) => {
      setLabel("");
      await qc.invalidateQueries({ queryKey: ["admin-premium-links"] });
      await copy(code);
    },
    onError: (e: Error) => toast({ title: "Não foi possível criar o link", description: e.message, variant: "destructive" }),
  });

  const disable = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("premium_links").update({ active: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-premium-links"] }),
    onError: (e: Error) => toast({ title: "Não foi possível desativar", description: e.message, variant: "destructive" }),
  });

  const validDays = Number.isInteger(days) && days >= 1 && days <= 3650;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Links de +Premium</h2>
        <p className="text-muted-foreground">
          Mande o link: quando a pessoa abrir e entrar na conta, ela recebe +Premium pelos dias que você definir. Cada link vale para 1 pessoa.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gift className="h-5 w-5 text-primary" /> Novo link</CardTitle>
          <CardDescription>O link é copiado assim que for criado. Quem tem o link consegue usá-lo, então envie só para quem deve receber.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="pl-label">Para quem (só para você)</Label>
              <Input id="pl-label" value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="Ex: Marina, influenciadora" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pl-days">Dias de +Premium</Label>
              <Input id="pl-days" type="number" min={1} max={3650} value={days} onChange={(e) => setDays(Number(e.target.value))} />
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((d) => (
                  <Button key={d} type="button" size="sm" variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{daysLabel(d)}</Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pl-exp">O link vence em (opcional)</Label>
              <Input id="pl-exp" type="date" value={expires} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setExpires(e.target.value)} />
              <p className="text-xs text-muted-foreground">Vazio: o link não vence.</p>
            </div>
          </div>
          <Button onClick={() => create.mutate()} disabled={!validDays || create.isPending}>
            {create.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Criar e copiar link
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Links criados</CardTitle>
          <CardDescription>Quem usou aparece aqui. Desativar impede o uso, mas não tira o +Premium de quem já resgatou.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadError ? (
            <div className="py-8 text-center text-destructive">Não foi possível carregar os links: {(loadError as Error).message}</div>
          ) : isLoading ? (
            <div className="py-8 text-center text-muted-foreground">Carregando…</div>
          ) : rows.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">Nenhum link ainda.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Para quem</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Usado por</TableHead>
                  <TableHead>Vence</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const st = statusOf(r);
                  const open = st.text === "Disponível";
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.label || <span className="text-muted-foreground">Sem nome</span>}</TableCell>
                      <TableCell>{daysLabel(r.days)}</TableCell>
                      <TableCell><Badge variant={st.tone}>{st.text}</Badge></TableCell>
                      <TableCell>{r.redeemer ?? "—"}</TableCell>
                      <TableCell>{r.expires_at ? new Date(r.expires_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => copy(r.code)} disabled={!open}>
                            <Copy className="mr-1 h-4 w-4" /> Copiar
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => disable.mutate(r.id)} disabled={!open || disable.isPending}>
                            <Ban className="mr-1 h-4 w-4" /> Desativar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Link2 className="h-3.5 w-3.5" /> O link tem a forma {window.location.origin}/premium/código
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
