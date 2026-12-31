import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type Row = { id: string; title: string; body: string; audience: string; email: string | null; send_at: string; sent_at: string | null; sent_count: number | null };
const AUDIENCE: [string, string][] = [["me", "Só para mim (teste)"], ["all", "Todos"], ["premium", "+Premium"], ["free", "Grátis"], ["couple", "Quem usa o +Couple"], ["driver", "Quem usa o +Driver"], ["email", "Uma pessoa, pelo e-mail"]];
const SCREENS: [string, string][] = [["/dashboard", "Início"], ["/assinaturas", "Assinaturas"], ["/vencimentos", "Vencimentos"], ["/cartoes", "Cartões"], ["/mais2", "+Couple"], ["/corridas", "+Driver"], ["/divididas", "+Share"], ["/investimentos", "+Invest"], ["/conta/plano", "Planos"], ["/changelog", "Novidades"]];
const EMPTY = { title: "", body: "", title_en: "", body_en: "", path: "/dashboard", audience: "me", email: "", send_at: "" };
const field = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

/** Notificações escritas aqui e enviadas para o app Android, na hora ou em um horário marcado. */
export const AdminPush = () => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const list = useQuery<Row[]>({
    queryKey: ["admin-push"], refetchInterval: 20_000,
    queryFn: async () => { const { data, error } = await db.from("push_campaigns").select("*").order("created_at", { ascending: false }).limit(50); if (error) throw error; return data; },
  });
  const send = async () => {
    const who = AUDIENCE.find(([v]) => v === form.audience)![1];
    if (form.audience !== "me" && !window.confirm(`Enviar "${form.title}" para: ${who}? Depois de enviado não dá para desfazer.`)) return;
    setBusy(true);
    const { error } = await db.from("push_campaigns").insert({
      title: form.title.trim(), body: form.body.trim(), title_en: form.title_en.trim() || null, body_en: form.body_en.trim() || null, path: form.path,
      audience: form.audience, email: form.audience === "email" ? form.email.trim() : null, send_at: form.send_at ? new Date(form.send_at).toISOString() : new Date().toISOString(),
    });
    setBusy(false);
    if (error) return toast({ title: "Não deu para salvar", description: error.message, variant: "destructive" });
    toast({ title: form.send_at ? "Agendado" : "Sai em até 1 minuto" });
    setForm(EMPTY);
    qc.invalidateQueries({ queryKey: ["admin-push"] });
  };
  const remove = async (id: string) => { await db.from("push_campaigns").delete().eq("id", id); qc.invalidateQueries({ queryKey: ["admin-push"] }); };
  const ready = form.title.trim() && form.body.trim() && (form.audience !== "email" || form.email.includes("@"));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Notificações</CardTitle><CardDescription>Chegam no app Android de quem deixou os avisos ligados.</CardDescription></CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="push-title">Título</Label><Input id="push-title" maxLength={80} value={form.title} onChange={set("title")} /></div>
            <div className="space-y-1.5"><Label htmlFor="push-body">Texto</Label><Textarea id="push-body" maxLength={240} value={form.body} onChange={set("body")} /></div>
            <div className="space-y-1.5"><Label htmlFor="push-title-en">Título em inglês (opcional)</Label><Input id="push-title-en" maxLength={80} value={form.title_en} onChange={set("title_en")} /></div>
            <div className="space-y-1.5"><Label htmlFor="push-body-en">Texto em inglês (opcional)</Label><Textarea id="push-body-en" maxLength={240} value={form.body_en} onChange={set("body_en")} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="push-who">Para quem</Label><select id="push-who" className={field} value={form.audience} onChange={set("audience")}>{AUDIENCE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div className="space-y-1.5"><Label htmlFor="push-path">Ao tocar, abre</Label><select id="push-path" className={field} value={form.path} onChange={set("path")}>{SCREENS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              {form.audience === "email" && <div className="space-y-1.5"><Label htmlFor="push-email">E-mail</Label><Input id="push-email" type="email" value={form.email} onChange={set("email")} /></div>}
              <div className="space-y-1.5"><Label htmlFor="push-at">Agendar (vazio: agora)</Label><Input id="push-at" type="datetime-local" value={form.send_at} onChange={set("send_at")} /></div>
            </div>
            <Button onClick={send} disabled={!ready || busy}><Send className="mr-2 h-4 w-4" />{form.send_at ? "Agendar" : "Enviar"}</Button>
          </div>
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Como aparece</p>
            <div className="flex gap-3 rounded-2xl bg-secondary p-4">
              <Bell className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{form.title || "Título"}</p><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{form.body || "Texto da notificação"}</p></div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Enviadas e agendadas</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {list.isError && <p className="text-sm text-destructive">Não deu para carregar.</p>}
          {list.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma ainda.</p>}
          {list.data?.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.title}</p>
                <p className="text-xs text-muted-foreground">{AUDIENCE.find(([v]) => v === r.audience)?.[1]}{r.email ? `: ${r.email}` : ""} · {r.sent_at ? `enviada a ${r.sent_count ?? 0} ${r.sent_count === 1 ? "pessoa" : "pessoas"}` : `agendada para ${new Date(r.send_at).toLocaleString("pt-BR")}`}</p>
              </div>
              {!r.sent_at && <Button variant="ghost" size="icon" aria-label="Cancelar envio" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></Button>}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
