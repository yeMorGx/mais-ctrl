// Abre o link curto que o Google Maps compartilha (maps.app.goo.gl) e devolve o endereço completo, que tem o lugar.
// O navegador não consegue seguir esse link sozinho. Só aceita links do Google Maps.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { expandMapLink } from "../_shared/mapLink.ts";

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
    const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await asUser.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => null);
    if (typeof body?.url !== "string" || body.url.length > 500) return json({ error: "Link inválido" }, 400);
    const url = await expandMapLink(body.url, async (u) => {
      const res = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(6_000) });
      await res.body?.cancel();
      return { status: res.status, location: res.headers.get("location") };
    });
    return json({ url });
  } catch (e) {
    console.error("expand-map-link", e instanceof Error ? e.message : "error");
    return json({ error: "O link do mapa não respondeu." }, 500);
  }
});
