// Lê o print da tela de ganhos com a IA do site (AI_API_URL, AI_API_KEY, AI_MODEL; AI_VISION_MODEL troca só o modelo que lê imagem).
// O print não é guardado nem escrito nos registros. Só fica a contagem de leituras do dia. PRINT_READS_PER_DAY muda o limite por pessoa (padrão 10).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { askAI, badImages, parseReading } from "../_shared/earnings.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await asUser.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const env = { url: Deno.env.get("AI_API_URL"), key: Deno.env.get("AI_API_KEY"), model: Deno.env.get("AI_VISION_MODEL") || Deno.env.get("AI_MODEL") };
    if (!env.url || !env.key || !env.model) { console.error("read-earnings: IA sem configuração"); return json({ state: "off" }); }

    const { images } = (await req.json().catch(() => null)) ?? {};
    const bad = badImages(images);
    if (bad) return json({ error: bad }, 400);

    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const set = Number(Deno.env.get("PRINT_READS_PER_DAY") ?? 10), cap = Number.isFinite(set) ? Math.max(0, Math.floor(set)) : 10;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: allowed, error } = await admin.rpc("claim_print_read", { _user_id: user.id, _day: today, _cap: cap });
    if (error) throw error;
    if (!allowed) return json({ state: "limit", cap });

    let text: string;
    try { text = await askAI(images, today, env as { url: string; key: string; model: string }); } catch (e) {
      // A IA não respondeu: a tentativa não conta.
      console.error("read-earnings:", e instanceof Error ? e.message : "erro");
      await admin.rpc("return_print_read", { _user_id: user.id, _day: today });
      return json({ state: "down" });
    }
    return json(parseReading(text, today));
  } catch (e) {
    console.error("read-earnings:", e instanceof Error ? e.message : "erro");
    return json({ error: "Não deu para ler o print." }, 500);
  }
});
