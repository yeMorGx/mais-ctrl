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
  script.onerror = () => done(new Error("The Open Finance widget did not load. Check your connection or script blockers and try again."));

  if (!existingScript) document.body.appendChild(script);

  window.setTimeout(() => {
    if (window.PluggyConnect) done();
    else done(new Error("The Open Finance widget took too long to load. Check your connection, turn off blockers for this site, and try again."));
  }, 12000);
});

const fmtBRL = (v: number) =>
  v.toLocaleString("en-US", { style: "currency", currency: "BRL" });

const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").trim();

export const CtrlAIChat = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const confirmDialog = useConfirm();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm **Ctrl AI** ✨\n\nI can help with **saving tips, subscription analysis, and money organization** even without connecting an account.\n\n> 💡 For **much more accurate** analysis (real spending, patterns, and duplicates), connect your account via **Open Finance** with the button above." },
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
          title: `Possible duplicate: ${arr.map((a) => a.name).join(", ")}`,
          description: `${arr.length} similar subscriptions found. Keeping only the cheapest saves you **${fmtBRL(total - min)}**/month.`,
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
            description: `I found no related transactions in the last 90 days. Cancelling saves you **${fmtBRL(Number(s.value))}**/month.`,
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
      if (error) throw new Error(error.message || "Could not start the connection");
      if (!data?.accessToken) throw new Error(data?.error || "No token received. Check the Pluggy credentials.");

      const pc = new window.PluggyConnect({
        connectToken: data.accessToken,
        includeSandbox: false,
        countries: ["BR"],
        ...(updateItemId ? { updateItem: updateItemId } : {}),
        onSuccess: async (itemData: any) => {
          const newItemId = itemData?.item?.id || updateItemId;
          toast({ title: "Bank connected!", description: "Importing accounts and transactions…" });
          const { data: syncData, error: syncErr } = await supabase.functions.invoke("pluggy-sync", {
            body: { itemId: newItemId },
          });
          qc.invalidateQueries({ queryKey: ["pluggy-items"] });
          qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
          qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
          if (syncErr) {
            toast({ title: "Connected, but the import failed", description: syncErr.message, variant: "destructive" });
          } else {
            toast({
              title: "All set!",
              description: `${syncData?.accounts ?? 0} account(s) and ${syncData?.transactions ?? 0} transaction(s) imported.`,
            });
          }
        },
        onError: (err: any) => {
          const msg = err?.message || err?.data?.message || "Falha ao conectar";
          setConnectionError(msg);
          toast({ title: "Widget error", description: msg, variant: "destructive" });
        },
      });
      pc.init();
    } catch (e: any) {
      setScriptStatus("error");
      setConnectionError(e.message);
      toast({ title: "Could not connect", description: e.message, variant: "destructive" });
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (itemId: string) => {
    toast({ title: "Sincronizando..." });
    const { data, error } = await supabase.functions.invoke("pluggy-sync", { body: { itemId } });
    if (error) toast({ title: "Could not sync", description: error.message, variant: "destructive" });
    else {
      toast({
        title: "Sincronizado!",
        description: `${data?.accounts ?? 0} account(s) · ${data?.transactions ?? 0} transaction(s).`,
      });
      qc.invalidateQueries({ queryKey: ["pluggy-items"] });
      qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
      qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
    }
  };

  const handleRemove = async (id: string) => {
    if (!(await confirmDialog({ title: "Remove this connected bank?", description: "Imported transactions will also be deleted.", confirmLabel: "Remove" }))) return;
    await supabase.from("pluggy_items").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["pluggy-items"] });
    qc.invalidateQueries({ queryKey: ["pluggy-accounts"] });
    qc.invalidateQueries({ queryKey: ["txs-for-ai"] });
  };

  const cancelSubscription = async (id: string) => {
    const { error } = await supabase.from("subscriptions").update({ is_active: false }).eq("id", id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: "Subscription cancelled", description: "Removed from your active list." });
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
      if (!(await confirmDialog({ title: `Cancel ${toCancel.length} subscription(s)?`, description: `${cheapest.name} stays active.`, confirmLabel: "Cancelar assinaturas", cancelLabel: "Back" }))) return;
      for (const s of toCancel) await cancelSubscription(s.id);
    } else {
      const s = subs.find((x: any) => x.id === rec.subIds[0]);
      if (!s) return;
      if (!(await confirmDialog({ title: `Cancel "${s.name}"?`, confirmLabel: "Cancel subscription", cancelLabel: "Back" }))) return;
      await cancelSubscription(s.id);
    }
    setDismissed((d) => new Set([...d, rec.id]));
  };

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    const newMessages: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ctrl-ai-chat", {
        body: { messages: newMessages.map((m) => ({ role: m.role, content: m.content })) },
      });
      if (error) {
        let errMsg = error.message;
        try { errMsg = JSON.parse((error as any)?.context?.body || "{}")?.error || errMsg; } catch {}
        if (errMsg === "limit_reached" || /402/.test(error.message || "")) {
          setMessages((p) => [...p, {
            role: "assistant",
            limitReached: true,
            content: "🚫 You've reached the **5 questions/month** limit on the Free plan.\n\nUpgrade to **Premium** to get:\n\n- 💬 **Unlimited** conversations with Ctrl AI\n- 📊 Detailed spending analysis\n- 🔔 Smart real-time alerts",
          }]);
          return;
        }
        throw new Error(errMsg);
      }
      setMessages((p) => [...p, { role: "assistant", content: data.content }]);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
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
          <p className="text-sm text-muted-foreground">Your smart financial assistant with Open Finance</p>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card className="p-4 bg-card">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Automatic recommendations</h3>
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
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{r.description}</ReactMarkdown>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" onClick={() => applyRec(r)} className="bg-gradient-primary">
                      {r.type === "duplicate" ? "Resolver" : "Cancel"}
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
            Open Finance connection status
          </h3>
          <Badge variant="outline" className="gap-1 border-transparent text-primary dark:text-primary">
            <ShieldCheck className="h-3 w-3" /> Real connection (official banks)
          </Badge>
        </div>

        <div className="rounded-lg bg-secondary/60 p-3 flex items-start gap-3">
          {scriptStatus === "loading" && !connectionError && (
            <>
              <Loader2 className="h-5 w-5 text-primary animate-spin shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Loading secure connection…</p>
                <p className="text-xs text-muted-foreground">Isso normalmente leva alguns segundos.</p>
              </div>
            </>
          )}
          {scriptStatus === "ready" && !connectionError && (
            <>
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Ready to connect your bank</p>
                <p className="text-xs text-muted-foreground">
                  You log in directly in your bank's own environment (Nubank, Itaú, Bradesco, Inter, C6, and others).
                  We only receive <strong>read-only</strong> balances and transactions. We never see your password.
                </p>
              </div>
            </>
          )}
          {(scriptStatus === "error" || connectionError) && (
            <>
              <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Could not connect</p>
                <p className="text-xs text-muted-foreground wrap-break-word">
                  {connectionError || "The widget failed to load. Check your connection or turn off script blockers."}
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
          Connections run in production mode (real banks). If the "Demo application" warning shows in the widget, the
          production approval for the Open Finance account is still pending.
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
          <p className="text-sm text-muted-foreground">No bank connected. Connect via Open Finance so Ctrl AI can read your real spending.</p>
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
                          {it.last_synced_at && ` · atualizado em ${new Date(it.last_synced_at).toLocaleString("en-US")}`}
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
                      <Button size="icon" variant="ghost" title="Remove" onClick={() => handleRemove(it.id)}><Trash2 className="h-4 w-4" /></Button>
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
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                  {m.limitReached && (
                    <div className="mt-3 pt-3 border-t border-border/50 flex flex-col sm:flex-row gap-2">
                      <Button onClick={() => navigate("/pricing")} className="bg-linear-to-r from-warning to-warning hover:opacity-90 text-warning-foreground shadow-glow">
                        <Crown className="h-4 w-4 mr-2" /> Fazer upgrade para Premium
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => navigate("/pricing")}>
                        See plans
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
            {["Review my subscriptions", "Where can I save?", "Monthly summary"].map((q) => (
              <Button key={q} variant="outline" size="sm" onClick={() => send(q)}>{q}</Button>
            ))}
          </div>
        )}

        <div className="border-t p-4 flex gap-2">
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
