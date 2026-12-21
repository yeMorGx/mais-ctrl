// +Ctrl Extension: recebe uma compra que a pessoa confirmou. Autentica pela chave da extensão (Bearer mce_...), sem JWT.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { purchaseHash, validatePurchase } from "../_shared/purchase.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const sha256 = async (s: string) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

const PER_MINUTE = 30;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "método não permitido" }, 405);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token.startsWith("mce_")) return json({ error: "chave inválida" }, 401);

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const { data: key } = await admin
    .from("extension_tokens")
    .select("id, user_id, revoked_at")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  if (!key || key.revoked_at) return json({ error: "chave inválida ou revogada" }, 401);

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await admin
    .from("web_purchases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", key.user_id)
    .eq("source", "extension")
    .gte("created_at", since);
  if ((count ?? 0) >= PER_MINUTE) return json({ error: "muitos registros, tente em instantes" }, 429);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "corpo inválido" }, 400); }
  const parsed = validatePurchase(raw);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const p = parsed.value;

  const hash = await purchaseHash(p);
  const { data: inserted, error } = await admin
    .from("web_purchases")
    .upsert(
      {
        user_id: key.user_id, store: p.store, store_domain: p.store_domain, item: p.item, amount: p.amount,
        purchased_on: p.purchased_on, kind: p.kind, billing_cycle: p.billing_cycle, category: p.category,
        url: p.url, source: "extension", hash,
      },
      { onConflict: "user_id,hash", ignoreDuplicates: true },
    )
    .select("id");
  if (error) return json({ error: "não foi possível registrar" }, 500);

  await admin.from("extension_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", key.id);

  if (!inserted || inserted.length === 0) return json({ id: null, duplicate: true });
  return json({ id: inserted[0].id, duplicate: false });
});
