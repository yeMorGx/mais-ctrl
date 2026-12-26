import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { cityKey, readSpots, readStations, stationId, summarize } from "../_shared/fuel.ts";

// Preço do combustível por cidade: lê a pesquisa aberta da ANP e grava um resumo em fuel_prices.
// Só o agendador chama (header x-cron-secret). ?part=leves (gasolina e etanol) ou ?part=pesados (diesel e GNV).
// ?part=postos só procura a posição dos postos que ainda não têm, um estado por vez (&uf=SP escolhe qual).
const BASE = "https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/shpc/qus";
const FILES: Record<string, string> = { leves: `${BASE}/ultimas-4-semanas-gasolina-etanol.csv`, pesados: `${BASE}/ultimas-4-semanas-diesel-gnv.csv` };
const CITIES = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado";
const REGISTER = "https://revendedoresapi.anp.gov.br/v1/combustivel";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${new URL(url).host} respondeu ${res.status}`);
  return res;
};

/** Guarda a posição dos postos de um estado. A ANP limita pedidos: é um estado por vez, página a página, com pausa. */
const locate = async (db: SupabaseClient, uf: string | null) => {
  let state = uf;
  if (!state) state = (await db.from("fuel_stations").select("state").is("checked_at", null).limit(1).maybeSingle()).data?.state ?? null;
  if (!state) return { state: null, left: 0 };
  // São Paulo tem mais postos do que cabe numa leitura.
  const todo: { id: string; state: string; city_key: string }[] = [];
  for (let from = 0; from === todo.length; from += 1000) {
    const { data, error } = await db.from("fuel_stations").select("id, state, city_key").eq("state", state).is("checked_at", null).order("id").range(from, from + 999);
    if (error) throw error;
    todo.push(...data);
    if (data.length < 1000) break;
  }
  if (!todo.length) return { state, left: 0 };

  const found = [];
  for (let page = 1, pages = 1; page <= pages && page <= 5; page++) {
    if (page > 1) await new Promise((done) => setTimeout(done, 2000));
    const body = await get(`${REGISTER}?uf=${state}&numeropagina=${page}`).then((r) => r.json());
    pages = body.searchPageFilter?.totalPagina ?? 1;
    for (const s of body.data ?? []) found.push({ cnpj: s.cnpj, municipio: s.municipio, latitude: s.latitude, longitude: s.longitude });
  }
  if (!found.length) throw new Error(`Cadastro vazio em ${state}`);
  const spots = readSpots(found), checked_at = new Date().toISOString();
  const rows = todo.map((s) => ({ ...s, lat: spots.get(s.id)?.lat ?? null, lng: spots.get(s.id)?.lng ?? null, checked_at }));
  for (let i = 0; i < rows.length; i += 1000) {
    const { error } = await db.from("fuel_stations").upsert(rows.slice(i, i + 1000), { onConflict: "id" });
    if (error) throw error;
  }
  return { state, checked: rows.length, located: rows.filter((r) => r.lat !== null).length };
};

serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) expected = ((await db.rpc("get_cron_secret")).data as string | null) ?? undefined;
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);

    const params = new URL(req.url).searchParams, part = params.get("part") ?? "leves", uf = params.get("uf");
    if (uf && !/^[A-Z]{2}$/.test(uf)) return json({ error: "uf inválida" }, 400);
    if (part === "postos") return json(await locate(db, uf));
    const file = FILES[part];
    if (!file) return json({ error: "part inválido" }, 400);

    const [csv, cities] = await Promise.all([get(file).then((r) => r.text()), get(CITIES).then((r) => r.json())]);
    const names = new Map<string, string>(cities.map((c: Record<string, string>) => [`${c["UF-sigla"]}|${cityKey(c["municipio-nome"])}`, c["municipio-nome"]]));
    const stations = readStations(csv), rows = summarize(stations, names);
    // Arquivo pela metade não pode substituir o que já está bom.
    if (rows.length < 100) throw new Error(`Arquivo incompleto: ${rows.length} linhas`);

    const updated_at = new Date().toISOString();
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await db.from("fuel_prices").upsert(rows.slice(i, i + 200).map((r) => ({ ...r, updated_at })), { onConflict: "state,city_key,fuel" });
      if (error) throw error;
    }

    // O mapa é um extra: se a ANP não responder, os preços já estão gravados e a busca fica para a próxima vez.
    let postos: unknown = null;
    try {
      const all = [...new Map(stations.map((s) => [stationId(s.id), { id: stationId(s.id), state: s.state, city_key: cityKey(s.city) }])).values()];
      for (let i = 0; i < all.length; i += 1000) {
        const { error } = await db.from("fuel_stations").upsert(all.slice(i, i + 1000), { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
      }
      postos = await locate(db, null);
    } catch (e) { console.error("[FUEL-PRICES] postos", e); }
    return json({ rows: rows.length, postos, last_day: rows.reduce((d, r) => (r.last_day > d ? r.last_day : d), "") });
  } catch (e) {
    console.error("[FUEL-PRICES]", e);
    return json({ error: e instanceof Error ? e.message : "Erro" }, 500);
  }
});
