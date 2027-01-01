// Endereço e foto de um lugar pelo nome, com dados do Google Maps pelo Apify (segredo APIFY_TOKEN).
// O app pergunta de novo até ficar pronto. A resposta fica guardada em public.place_lookups. PLACE_LOOKUPS_PER_DAY limita quantos lugares o app inteiro paga por dia (padrão 30); cada casal, até 15.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { around, keyOf, lookupInput, type Scope, toPlaces } from "../_shared/lookup.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const API = "https://api.apify.com/v2";
const EACH = 15;
const FIELDS = "placeId,title,url,location,permanentlyClosed,isAdvertisement,categoryName,address,imageUrl";

const apify = async (token: string, path: string, init?: RequestInit) => {
  const res = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(15_000) });
  // O tipo do erro diz o motivo (crédito, pedido inválido) e nunca traz o token.
  if (!res.ok) throw new Error(`apify ${res.status} ${(await res.json().catch(() => null))?.error?.type ?? ""}`);
  return res.json();
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await asUser.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const token = Deno.env.get("APIFY_TOKEN");
    if (!token) return json({ state: "off", items: [] });

    const body = await req.json().catch(() => null);
    const q = typeof body?.q === "string" ? body.q.replace(/\s+/g, " ").trim().slice(0, 100) : "", key = keyOf(q), scope: Scope = body?.scope === "point" ? "point" : "region";
    const near = (v: unknown, max: number) => (typeof v === "number" && Math.abs(v) <= max ? around(v, scope) : null);
    const lat = near(body?.lat, 90), lng = near(body?.lng, 180);
    if (key.length < 2 || lat === null || lng === null) return json({ error: "Busca inválida" }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: couple } = await admin.from("couples").select("id").or(`owner_id.eq.${user.id},partner_id.eq.${user.id}`).limit(1).maybeSingle();
    if (!couple) return json({ error: "Essa busca é do espaço do casal." }, 403);

    const limit = Number(Deno.env.get("PLACE_LOOKUPS_PER_DAY") ?? 30);
    const cap = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 30;
    const { data: got, error } = await admin.rpc("claim_place_lookup", { _couple_id: couple.id, _key: key, _scope: scope, _lat: lat, _lng: lng, _cap: cap, _each: EACH });
    if (error) throw error;
    if (!got.id) return json({ state: "limited", items: [] });
    const mark = async (row: Record<string, unknown>) => {
      const { error } = await admin.from("place_lookups").update(row).eq("id", got.id);
      if (error) throw error;
    };

    if (got.created) {
      try {
        // US$ 0,50 é o menor teto que este buscador aceita; quem limita o gasto de fato é o número de lugares.
        const run = await apify(token, "/acts/compass~crawler-google-places/runs?timeout=90&maxTotalChargeUsd=0.50", { method: "POST", body: JSON.stringify(lookupInput(q, lat, lng, scope)) });
        await mark({ run_id: run.data.id });
        return json({ state: "searching", items: [] });
      } catch (e) {
        const why = e instanceof Error ? e.message : "error";
        console.error("place-lookup start", why);
        // Recusada (4xx): nada foi cobrado, então não gasta a vez do casal. Em outra falha ela pode ter começado, e repetir cobraria de novo.
        if (why.startsWith("apify 4")) await admin.from("place_lookups").delete().eq("id", got.id);
        else await mark({ status: "failed" });
        return json({ state: "off", items: [] });
      }
    }
    if (got.status !== "searching") return json({ state: "ready", items: got.items });
    if (!got.run_id) return json({ state: "searching", items: [] });

    const { data: run } = await apify(token, `/actor-runs/${encodeURIComponent(got.run_id)}`);
    const going = ["READY", "RUNNING", "TIMING-OUT", "ABORTING"].includes(run.status);
    // O buscador ainda gasta alguns segundos depois de achar: o que já apareceu serve.
    const items = toPlaces(await apify(token, `/datasets/${encodeURIComponent(run.defaultDatasetId)}/items?clean=true&limit=10&fields=${FIELDS}`));
    if (going) return json({ state: "searching", items });
    await mark(items.length || run.status === "SUCCEEDED" ? { status: "ready", items } : { status: "failed" });
    return json({ state: "ready", items });
  } catch (e) {
    console.error("place-lookup", e instanceof Error ? e.message : "error");
    return json({ error: "A busca do lugar não respondeu." }, 500);
  }
});
