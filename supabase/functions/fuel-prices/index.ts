import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { cityKey, readStations, summarize } from "../_shared/fuel.ts";

// Preço do combustível por cidade: lê a pesquisa aberta da ANP e grava um resumo em fuel_prices.
// Só o agendador chama (header x-cron-secret). ?part=leves (gasolina e etanol) ou ?part=pesados (diesel e GNV).
const BASE = "https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/shpc/qus";
const FILES: Record<string, string> = { leves: `${BASE}/ultimas-4-semanas-gasolina-etanol.csv`, pesados: `${BASE}/ultimas-4-semanas-diesel-gnv.csv` };
const CITIES = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${new URL(url).host} respondeu ${res.status}`);
  return res;
};

serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) expected = ((await db.rpc("get_cron_secret")).data as string | null) ?? undefined;
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);

    const file = FILES[new URL(req.url).searchParams.get("part") ?? "leves"];
    if (!file) return json({ error: "part inválido" }, 400);

    const [csv, cities] = await Promise.all([get(file).then((r) => r.text()), get(CITIES).then((r) => r.json())]);
    const names = new Map<string, string>(cities.map((c: Record<string, string>) => [`${c["UF-sigla"]}|${cityKey(c["municipio-nome"])}`, c["municipio-nome"]]));
    const rows = summarize(readStations(csv), names);
    // Arquivo pela metade não pode substituir o que já está bom.
    if (rows.length < 100) throw new Error(`Arquivo incompleto: ${rows.length} linhas`);

    const updated_at = new Date().toISOString();
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await db.from("fuel_prices").upsert(rows.slice(i, i + 200).map((r) => ({ ...r, updated_at })), { onConflict: "state,city_key,fuel" });
      if (error) throw error;
    }
    return json({ rows: rows.length, last_day: rows.reduce((d, r) => (r.last_day > d ? r.last_day : d), "") });
  } catch (e) {
    console.error("[FUEL-PRICES]", e);
    return json({ error: e instanceof Error ? e.message : "Erro" }, 500);
  }
});
