import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Send, Plug, Loader2, Building2, RefreshCw, Trash2, AlertTriangle, Lightbulb, Crown, X, Copy, Info, CheckCircle2, XCircle, FlaskConical, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { aiLimitText, aiLimitView, type AiLimit } from "@/lib/aiLimit";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useConfirm } from "@/components/hero/ConfirmDialog";

declare global {
  interface Window { PluggyConnect: any; }
}

interface Msg { role: "user" | "assistant"; content: string; limitReached?: boolean; }

const PLUGGY_CONNECT_SCRIPT_URL = "https://cdn.pluggy.ai/pluggy-connect/latest/pluggy-connect.js";

const loadPluggyConnect = () => new Promise<void>((resolve, reject) => {
  if (window.PluggyConnect) return resolve();

  const previousScript = document.getElementById("pluggy-connect-script") as HTMLScriptElement | null;
  if (previousScript && previousScript.src !== PLUGGY_CONNECT_SCRIPT_URL) previousScript.remove();

  const existingScript = document.getElementById("pluggy-connect-script") as HTMLScriptElement | null;
  let settled = false;
  const done = (error?: Error) => {
    if (settled) return;
    settled = true;
    error ? reject(error) : resolve();
  };

  const script = existingScript || document.createElement("script");
  script.id = "pluggy-connect-script";
  script.src = PLUGGY_CONNECT_SCRIPT_URL;
  script.async = true;
  script.onload = () => done();
  script.onerror = () => done(new Error("Widget do Open Finance não carregou. Verifique sua conexão ou bloqueadores de script e tente novamente."));

  if (!existingScript) document.body.appendChild(script);

  window.setTimeout(() => {
    if (window.PluggyConnect) done();
    else done(new Error("Widget do Open Finance demorou para carregar. Verifique sua conexão, desative bloqueadores para este site e tente novamente."));
  }, 12000);
});

const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").trim();

export const CtrlAIChat = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const confirmDialog = useConfirm();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Oi! Eu sou a **Ctrl AI** ✨\n\nPosso te ajudar com **dicas de economia, análise de assinaturas e organização financeira** mesmo sem conectar nenhuma conta.\n\n> 💡 Para análises **muito mais precisas** (gastos reais, padrões e duplicatas), conecte sua conta via **Open Finance** no botão acima." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [scriptStatus, setScriptStatus] = useState<"loading" | "ready" | "error">("loading");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const probeScript = () => {
    setScriptStatus("loading");
    loadPluggyConnect()
      .then(() => setScriptStatus("ready"))
      .catch(() => setScriptStatus("error"));
  };

  useEffect(() => {
    probeScript();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const { data: limit } = useQuery<AiLimit | null>({
    queryKey: ["ai-limit"],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    queryFn: async () => { const { data, error } = await (supabase as any).rpc("my_ai_limit"); if (error) throw error; return data; },
  });
  const { data: items = [] } = useQuery({
    queryKey: ["pluggy-items"],
    queryFn: async () => {
      const { data } = await supabase.from("pluggy_items").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["pluggy-accounts"],
    queryFn: async () => {
      const { data } = await supabase.from("pluggy_accounts").select("*").order("created_at", { ascending: true });
      return data || [];
    },
  });



  const { data: subs = [] } = useQuery({
    queryKey: ["subs-for-ai"],
    queryFn: async () => {
      const { data } = await supabase.from("subscriptions").select("*").eq("is_active", true);
      return data || [];
    },
  });

  const { data: txs = [] } = useQuery({
    queryKey: ["txs-for-ai"],
    queryFn: async () => {
      const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
      const { data } = await supabase.from("pluggy_transactions").select("description,amount,date").gte("date", since);
      return data || [];
    },
  });

  // Auto recommendations
  const recommendations = useMemo(() => {
    const recs: { id: string; type: "duplicate" | "unused"; title: string; description: string; subIds: string[]; saving: number; }[] = [];

    // Duplicates: same normalized name OR similar prefix
    const groups = new Map<string, any[]>();
    for (const s of subs) {
      const key = normalize(s.name).split(" ")[0];
      if (!key) continue;
      const arr = groups.get(key) || [];
      arr.push(s);
      groups.set(key, arr);
    }
    for (const [key, arr] of groups) {
      if (arr.length >= 2) {
        const total = arr.reduce((sum, x) => sum + Number(x.value || 0), 0);
        const min = Math.min(...arr.map((x) => Number(x.value || 0)));
        recs.push({
          id: `dup-${key}`,
          type: "duplicate",
          title: `Possível duplicata: ${arr.map((a) => a.name).join(", ")}`,
          description: `${arr.length} assinaturas parecidas detectadas. Mantendo só a mais barata você economiza **${fmtBRL(total - min)}**/mês.`,
          subIds: arr.map((a) => a.id),
          saving: total - min,
        });
      }
    }

    // Unused: subscription name not seen in last 90 days of transactions
    if (txs.length > 0) {
      for (const s of subs) {
        const norm = normalize(s.name);
        if (!norm) continue;
        const seen = txs.some((t: any) => normalize(t.description || "").includes(norm));
        if (!seen) {
          recs.push({
            id: `unused-${s.id}`,
            type: "unused",
            title: `${s.name} parece pouco usada`,
            description: `Não vi nenhuma transação relacionada nos últimos 90 dias. Cancelar economiza **${fmtBRL(Number(s.value))}**/mês.`,
            subIds: [s.id],
            saving: Number(s.value),
          });
        }
      }
    }

    return recs.filter((r) => !dismissed.has(r.id));
  }, [subs, txs, dismissed]);

  const handleConnect = async (updateItemId?: string) => {
    setConnecting(true);
    setConnectionError(null);
    try {
      setScriptStatus("loading");
      await loadPluggyConnect();
      setScriptStatus("ready");

      const { data, error } = await supabase.functions.invoke("pluggy-connect-token", {
        body: updateItemId ? { itemId: updateItemId } : {},
      });
      if (error) throw new Error(error.message || "Falha ao iniciar conexão");
      if (!data?.accessToken) throw new Error(data?.error || "Token não recebido. Verifique as credenciais Pluggy.");

      const pc = new window.PluggyConnect({
        connectToken: data.accessToken,
        includeSandbox: false,
        countries: ["BR"],
        ...(updateItemId ? { updateItem: updateItemId } : {}),
        onSuccess: async (itemData: any) => {
          const newItemId = itemData?.item?.id || updateItemId;
          toast({ title: "Banco conectado!", description: "Importando contas e transações…" });
          const { data: syncData, error: syncErr } = await supabase.functions.invoke("pluggy-sync", {
            body: { itemId: newItemId },
          });
          qc.invalidateQueries({ queryKey: ["pluggy-items"] });
          qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
          qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
          if (syncErr) {
            toast({ title: "Conectado, mas a importação falhou", description: syncErr.message, variant: "destructive" });
          } else {
            toast({
              title: "Tudo pronto!",
              description: `${syncData?.accounts ?? 0} conta(s) e ${syncData?.transactions ?? 0} transação(ões) importadas.`,
            });
          }
        },
        onError: (err: any) => {
          const msg = err?.message || err?.data?.message || "Falha ao conectar";
          setConnectionError(msg);
          toast({ title: "Erro no widget", description: msg, variant: "destructive" });
        },
      });
      pc.init();
    } catch (e: any) {
      setScriptStatus("error");
      setConnectionError(e.message);
      toast({ title: "Não foi possível conectar", description: e.message, variant: "destructive" });
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (itemId: string) => {
    toast({ title: "Sincronizando..." });
    const { data, error } = await supabase.functions.invoke("pluggy-sync", { body: { itemId } });
    if (error) toast({ title: "Erro ao sincronizar", description: error.message, variant: "destructive" });
    else {
      toast({
        title: "Sincronizado!",
        description: `${data?.accounts ?? 0} conta(s) · ${data?.transactions ?? 0} transação(ões).`,
      });
      qc.invalidateQueries({ queryKey: ["pluggy-items"] });
      qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
      qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
    }
  };

  const handleRemove = async (id: string) => {
    if (!(await confirmDialog({ title: "Remover este banco conectado?", description: "As transações importadas também serão apagadas.", confirmLabel: "Remover" }))) return;
    await supabase.from("pluggy_items").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["pluggy-items"] });
    qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
    qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
  };

  const cancelSubscription = async (id: string) => {
    const { error } = await supabase.from("subscriptions").update({ is_active: false }).eq("id", id);
    if (error) return toast({ title: "Erro", description: error.message, variant: "destructive" });
    toast({ title: "Assinatura cancelada", description: "Removida da sua lista ativa." });
    qc.invalidateQueries({ queryKey: ["subs-for-ai"] });
    qc.invalidateQueries({ queryKey: ["all-subscriptions"] });
    qc.invalidateQueries({ queryKey: ["subscriptions"] });
  };

  const applyRec = async (rec: typeof recommendations[number]) => {
    if (rec.type === "duplicate") {
      // keep cheapest, cancel others
      const list = subs.filter((s: any) => rec.subIds.includes(s.id));
      const cheapest = list.reduce((m: any, x: any) => (Number(x.value) < Number(m.value) ? x : m), list[0]);
      const toCancel = list.filter((s: any) => s.id !== cheapest.id);
      if (!(await confirmDialog({ title: `Cancelar ${toCancel.length} assinatura(s)?`, description: `${cheapest.name} continua ativa.`, confirmLabel: "Cancelar assinaturas", cancelLabel: "Voltar" }))) return;
      for (const s of toCancel) await cancelSubscription(s.id);
    } else {
      const s = subs.find((x: any) => x.id === rec.subIds[0]);
      if (!s) return;
      if (!(await confirmDialog({ title: `Cancelar "${s.name}"?`, confirmLabel: "Cancelar assinatura", cancelLabel: "Voltar" }))) return;
      await cancelSubscription(s.id);
    }
    setDismissed((d) => new Set([...d, rec.id]));
  };

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    const newMessages: Msg[] = [...messages.filter((m) => !m.limitReached), { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ctrl-ai-chat", {
        body: { messages: newMessages.map((m) => ({ role: m.role, content: m.content })) },
      });
      void qc.invalidateQueries({ queryKey: ["ai-limit"] });
      if (error) {
        const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
        if (body?.error === "limit_reached") {
          setMessages((p) => [...p, { role: "assistant", limitReached: true, content: body.state ? aiLimitText(body.state, new Date()) : "Você chegou ao limite de perguntas do seu plano." }]);
          return;
        }
        throw new Error(body?.error ?? "Não consegui responder agora. Tente de novo em instantes.");
      }
      setMessages((p) => [...p, { role: "assistant", content: data.content }]);
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-soft">
          <Sparkles className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Ctrl AI</h1>
          <p className="text-sm text-muted-foreground">Sua assistente financeira inteligente com Open Finance</p>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card className="p-4 bg-card">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Recomendações automáticas</h3>
            <Badge variant="secondary" className="ml-auto">{recommendations.length}</Badge>
          </div>
          <div className="grid gap-2">
            <AnimatePresence>
              {recommendations.map((r) => (
                <motion.div
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-secondary/60"
                >
                  <div className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    r.type === "duplicate" ? "bg-warning/15 text-warning" : "bg-foreground/5 text-foreground"
                  }`}>
                    {r.type === "duplicate" ? <Copy className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{r.title}</p>
                    <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-0 text-muted-foreground">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img", "a"]} unwrapDisallowed>{r.description}</ReactMarkdown>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" onClick={() => applyRec(r)} className="bg-gradient-primary">
                      {r.type === "duplicate" ? "Resolver" : "Cancelar"}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDismissed((d) => new Set([...d, r.id]))}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>
      )}

      {/* Open Finance status panel */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h3 className="font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Status da conexão Open Finance
          </h3>
          <Badge variant="outline" className="gap-1 border-transparent text-primary dark:text-primary">
            <ShieldCheck className="h-3 w-3" /> Conexão real (bancos oficiais)
          </Badge>
        </div>

        <div className="rounded-lg bg-secondary/60 p-3 flex items-start gap-3">
          {scriptStatus === "loading" && !connectionError && (
            <>
              <Loader2 className="h-5 w-5 text-primary animate-spin shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Carregando conexão segura…</p>
                <p className="text-xs text-muted-foreground">Isso normalmente leva alguns segundos.</p>
              </div>
            </>
          )}
          {scriptStatus === "ready" && !connectionError && (
            <>
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Pronto para conectar seu banco</p>
                <p className="text-xs text-muted-foreground">
                  Você entra direto no ambiente do seu banco (Nubank, Itaú, Bradesco, Inter, C6 e outros).
                  Nós recebemos apenas <strong>leitura</strong> de saldos e transações — nunca sua senha.
                </p>
              </div>
            </>
          )}
          {(scriptStatus === "error" || connectionError) && (
            <>
              <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Não foi possível conectar</p>
                <p className="text-xs text-muted-foreground wrap-break-word">
                  {connectionError || "Falha ao carregar o widget. Verifique sua conexão ou desative bloqueadores de script."}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setConnectionError(null); probeScript(); }}
                disabled={connecting}
              >
                <RefreshCw className="h-3 w-3 mr-1" /> Tentar novamente
              </Button>
            </>
          )}
        </div>

        <p className="mt-2 inline-flex items-start gap-1 text-xs text-muted-foreground">
          <FlaskConical className="h-3 w-3 mt-0.5 shrink-0" />
          Conexões em modo produção (bancos reais). Se aparecer o aviso "Aplicação demo" no widget, a
          liberação de produção da conta Open Finance ainda está pendente de aprovação.
        </p>

      </Card>

      {/* Connected accounts */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold flex items-center gap-2"><Building2 className="h-4 w-4" /> Bancos conectados</h3>
          <Button size="sm" onClick={() => handleConnect()} disabled={connecting} className="bg-gradient-primary">
            {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4 mr-2" />}
            Conectar banco
          </Button>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum banco conectado. Conecte via Open Finance para que a Ctrl AI leia seus gastos reais.</p>
        ) : (
          <div className="grid gap-2">
            {items.map((it: any) => {
              const itemAccounts = accounts.filter((a: any) => a.item_id === it.id);
              const total = itemAccounts.reduce((s: number, a: any) => s + Number(a.balance || 0), 0);
              const needsAttention = it.status && !["UPDATED", "UPDATING"].includes(it.status);
              return (
                <div key={it.id} className="p-3 rounded-lg bg-secondary/60">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {it.institution_logo && <img src={it.institution_logo} alt="" className="h-8 w-8 rounded" />}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{it.institution_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {needsAttention ? "Precisa reconectar" : "Conectado"}
                          {it.last_synced_at && ` · atualizado em ${new Date(it.last_synced_at).toLocaleString("pt-BR")}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {itemAccounts.length > 0 && (
                        <span className="text-sm font-semibold mr-1">{fmtBRL(total)}</span>
                      )}
                      {needsAttention && (
                        <Button size="sm" variant="outline" onClick={() => handleConnect(it.pluggy_item_id)} disabled={connecting}>
                          Reconectar
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" title="Sincronizar" onClick={() => handleSync(it.pluggy_item_id)}><RefreshCw className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" title="Remover" onClick={() => handleRemove(it.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  {itemAccounts.length > 0 && (
                    <div className="mt-2 grid gap-1 pl-11">
                      {itemAccounts.map((a: any) => (
                        <div key={a.id} className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="truncate">{a.name || a.type}</span>
                          <span>{fmtBRL(Number(a.balance || 0))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>


      {/* Chat */}
      <Card className="flex flex-col h-[600px]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  m.role === "user"
                    ? "bg-gradient-primary text-primary-foreground"
                    : "bg-muted/60 backdrop-blur-sm"
                }`}>
                  <div className={`prose prose-sm dark:prose-invert max-w-none
                    [&>*:first-child]:mt-0 [&>*:last-child]:mb-0
                    [&_p]:my-2 [&_ul]:my-2 [&_ol]:my-2 [&_li]:my-0.5
                    [&_h1]:text-base [&_h2]:text-base [&_h3]:text-sm
                    [&_h1]:mt-3 [&_h2]:mt-3 [&_h3]:mt-2 [&_h1]:mb-1 [&_h2]:mb-1 [&_h3]:mb-1
                    [&_table]:my-2 [&_table]:text-xs
                    [&_code]:text-xs [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-foreground/10
                    [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground
                    ${m.role === "user" ? "**:text-primary-foreground" : ""}
                  `}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img", "a"]} unwrapDisallowed>{m.content}</ReactMarkdown>
                  </div>
                  {m.limitReached && limit?.plan !== "premium" && (
                    <div className="mt-3 pt-3 border-t border-border/50 flex flex-col sm:flex-row gap-2">
                      <Button onClick={() => navigate("/pricing")} className="bg-linear-to-r from-warning to-warning hover:opacity-90 text-warning-foreground shadow-glow">
                        <Crown className="h-4 w-4 mr-2" /> Ter mais perguntas
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted/60 rounded-2xl px-4 py-3 flex gap-1">
                <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}
        </div>

        {messages.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {["Analise minhas assinaturas", "Onde posso economizar?", "Resumo do mês"].map((q) => (
              <Button key={q} variant="outline" size="sm" onClick={() => send(q)}>{q}</Button>
            ))}
          </div>
        )}

        {limit && (() => {
          const v = aiLimitView(limit, new Date());
          return (
            <div className="border-t px-4 pt-3">
              <div className="flex flex-wrap justify-between gap-x-3 text-xs"><span className="font-medium">{v.label}</span><span className="text-muted-foreground">{v.hint}</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={`h-full rounded-full transition-[width] duration-500 ${v.part >= 0.8 ? "bg-warning" : "bg-primary"}`} style={{ width: `${v.part * 100}%` }} /></div>
            </div>
          );
        })()}
        <div className="p-4 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
            placeholder="Pergunte sobre seus gastos..."
            disabled={loading}
          />
          <Button onClick={() => send()} disabled={loading || !input.trim()} className="bg-gradient-primary">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
};
