import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { buildPrompt, isAttack, REFUSAL, safeAnswer, trustedHistory } from "../../../src/lib/aiGuard.ts";
import { cleanMessages } from "../../../src/lib/aiLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AI_API_URL = Deno.env.get("AI_API_URL");
const AI_API_KEY = Deno.env.get("AI_API_KEY");
const AI_MODEL = Deno.env.get("AI_MODEL");

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  let giveBack: (() => Promise<void>) | null = null;
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // A contagem de perguntas é do servidor: a pessoa só lê a dela.
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

    if (Number(req.headers.get("content-length") ?? 0) > 200_000) return json({ error: "Mensagem grande demais." }, 413);
    const asked = cleanMessages((await req.json().catch(() => null))?.messages);
    if (!asked.length) return json({ error: "Escreva uma pergunta." }, 400);
    if (!AI_API_URL || !AI_API_KEY || !AI_MODEL) return json({ error: "AI provider not configured" }, 503);

    // Todo plano tem limite, por janela de 5 horas e por semana. A conta é feita no banco.
    const { data: limit, error: limitError } = await admin.rpc("take_ai_question", { p_user: user.id });
    if (limitError) throw limitError;
    if (!limit.allowed) return json({ error: "limit_reached", limit: limit.limit, state: limit }, 402);
    // Sem resposta da IA, a pergunta volta para a conta da pessoa.
    giveBack = async () => { await admin.rpc("give_back_ai_question", { p_user: user.id }); };

    // Tentativa de mudar as regras: responde sem chamar a IA. A pergunta conta, para não dar para tentar sem parar.
    if (isAttack(asked[asked.length - 1].content)) return json({ content: REFUSAL, limit });
    const { data: written } = await admin.from("ai_chat_messages").select("content").eq("user_id", user.id).eq("role", "assistant").order("created_at", { ascending: false }).limit(60);
    const messages = trustedHistory(asked, (written ?? []).map((m) => m.content as string));

    // Build financial context
    const [{ data: accounts }, { data: txs }, { data: subs }, { data: financings }] = await Promise.all([
      supabase.from("pluggy_accounts").select("name,type,balance,currency").eq("user_id", user.id),
      supabase.from("pluggy_transactions").select("description,amount,date,category").eq("user_id", user.id).order("date", { ascending: false }).limit(100),
      supabase.from("subscriptions").select("name,value,frequency").eq("user_id", user.id),
      supabase.from("financings").select("name,asset_type,installment_value,current_installment,term_months").eq("user_id", user.id),
    ]);

    const totalBalance = (accounts || []).reduce((s: number, a: any) => s + Number(a.balance || 0), 0);
    const monthlySubs = (subs || []).reduce((s: number, x: any) => s + Number(x.value || 0), 0);
    const monthlyFin = (financings || []).reduce((s: number, x: any) => s + Number(x.installment_value || 0), 0);

    // As regras ficam separadas dos dados, dentro de um bloco com nome sorteado a cada pergunta.
    const nonce = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const context = buildPrompt({
      saldo_total: Number(totalBalance.toFixed(2)), contas: accounts || [],
      assinaturas_por_mes: Number(monthlySubs.toFixed(2)), assinaturas: subs || [],
      financiamentos_por_mes: Number(monthlyFin.toFixed(2)), financiamentos: financings || [],
      transacoes_recentes: (txs || []).slice(0, 50),
    }, nonce);


    const aiRes = await fetch(AI_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [{ role: "system", content: context }, ...messages],
        max_tokens: 1200,
      }),
      signal: AbortSignal.timeout(45_000),
    });

    const aiJson = await aiRes.json().catch(() => null);
    const raw = aiJson?.choices?.[0]?.message?.content;
    const content = typeof raw === "string" ? safeAnswer(raw, nonce) : "";
    if (!aiRes.ok || !content) {
      await giveBack();
      giveBack = null;
      return json({ error: "Não consegui responder agora. Tente de novo em instantes." }, aiRes.status === 429 ? 429 : 502);
    }
    giveBack = null;

    // Save messages
    const lastUser = messages[messages.length - 1];
    await admin.from("ai_chat_messages").insert([
      { user_id: user.id, role: "user", content: lastUser.content },
      { user_id: user.id, role: "assistant", content },
    ]);

    return json({ content, limit });
  } catch (e) {
    console.error(e);
    await giveBack?.().catch(() => undefined);
    return new Response(JSON.stringify({ error: "Não consegui responder agora. Tente de novo em instantes." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
