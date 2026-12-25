// Sugestões de lugares perto do casal, com dados do Google Maps pelo Apify (segredo APIFY_TOKEN).
// Uma busca por semana por região, tipo e distância, guardada em public.place_suggestions. PLACE_SEARCHES_PER_DAY limita o gasto do site inteiro (padrão 6), e cada casal faz até 3 por dia. Cada uma traz até 20 lugares, cerca de US$ 0,08.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { blur, DEFAULT_REACH, REACH, searchInput, toSuggestions, type Want, WANTS, weekOf } from "../_shared/nearby.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const API = "https://api.apify.com/v2";
const EACH = 3;
const FIELDS = "placeId,title,url,location,totalScore,reviewsCount,permanentlyClosed,temporarilyClosed,isAdvertisement,searchString,categoryName,neighborhood,city,address,price,imageUrl";
const week = (at: Date) => weekOf(at.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }));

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
    if (!token) return json({ state: "off", day: null, items: [] });

    const body = await req.json().catch(() => null);
    // Site antigo não manda tipo nem distância.
    const want: Want = WANTS.includes(body?.want) ? body.want : "all", reach: number = REACH.includes(body?.reach) ? body.reach : DEFAULT_REACH;
    const near = (v: unknown, max: number) => (typeof v === "number" && Math.abs(v) <= max ? blur(v, reach) : null);
    const lat = near(body?.lat, 90), lng = near(body?.lng, 180);
    if (lat === null || lng === null) return json({ error: "Região inválida" }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: couple } = await admin.from("couples").select("id").or(`owner_id.eq.${user.id},partner_id.eq.${user.id}`).limit(1).maybeSingle();
    if (!couple) return json({ error: "As sugestões são do espaço do casal." }, 403);

    const limit = Number(Deno.env.get("PLACE_SEARCHES_PER_DAY") ?? 6);
    const cap = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 6;
    const { data: got, error } = await admin.rpc("claim_place_search", { _couple_id: couple.id, _lat: lat, _lng: lng, _cap: cap, _kind: want, _km: reach, _each: EACH });
    if (error) throw error;
    const mark = async (row: Record<string, unknown>) => {
      const { error } = await admin.from("place_suggestions").update(row).eq("id", got.id);
      if (error) throw error;
    };
    const last = (state: "ready" | "searching") => json({ state, day: got.day, items: got.items, spare: got.spare, limited: !got.id });

    if (got.created) {
      try {
        // US$ 0,50 é o menor teto que este buscador aceita; quem limita o gasto de fato são os 20 lugares.
        const run = await apify(token, "/acts/compass~crawler-google-places/runs?timeout=180&maxTotalChargeUsd=0.50", { method: "POST", body: JSON.stringify(searchInput(lat, lng, week(new Date()), want, reach)) });
        await mark({ run_id: run.data.id });
        return last("searching");
      } catch (e) {
        const why = e instanceof Error ? e.message : "error";
        console.error("place-suggestions start", why);
        // Recusada (4xx): nada foi cobrado, então não gasta a vez do casal. Em outra falha ela pode ter começado, e repetir cobraria de novo.
        if (why.startsWith("apify 4")) await admin.from("place_suggestions").delete().eq("id", got.id);
        else await mark({ status: "failed" });
        return last("ready");
      }
    }
    if (got.status !== "searching") return last("ready");
    if (!got.run_id) return last("searching");

    const { data: run } = await apify(token, `/actor-runs/${encodeURIComponent(got.run_id)}`);
    if (["READY", "RUNNING", "TIMING-OUT", "ABORTING"].includes(run.status)) return last("searching");
    // Parou no tempo ou no teto de gasto: o que já veio vale.
    const rows = await apify(token, `/datasets/${encodeURIComponent(run.defaultDatasetId)}/items?clean=true&limit=40&fields=${FIELDS}`);
    const items = toSuggestions(rows, week(new Date(run.startedAt)), want);
    if (!items.length) { await mark({ status: "failed" }); return last("ready"); }
    await mark({ status: "ready", items });
    return json({ state: "ready", day: new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }), items, spare: got.spare, limited: false });
  } catch (e) {
    console.error("place-suggestions", e instanceof Error ? e.message : "error");
    return json({ error: "As sugestões não responderam." }, 500);
  }
});
