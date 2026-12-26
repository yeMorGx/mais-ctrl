import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { isoDay, type Fuel, type RunCost, type RunDay, type RunEarning, type RunProfile } from "@/lib/runs";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type Data = { profile: RunProfile | null; days: RunDay[]; costs: RunCost[] };
export type EarningDraft = Omit<RunEarning, "id">;
export type DayDraft = Omit<RunDay, "id" | "driver_earnings">;

/** Corridas e entregas do último ano: cadastro, dias com os ganhos, e gastos do trabalho. */
export const useRuns = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["runs", user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Data> => {
      const now = new Date(), from = isoDay(new Date(now.getFullYear() - 1, now.getMonth(), 1));
      const [profile, days, costs] = await Promise.all([
        db.from("driver_profiles").select("*").eq("user_id", user!.id).maybeSingle(),
        db.from("driver_days").select("*, driver_earnings(*)").eq("user_id", user!.id).gte("work_date", from).order("work_date", { ascending: false }),
        db.from("driver_costs").select("*").eq("user_id", user!.id).gte("spent_on", from).order("spent_on", { ascending: false }),
      ]);
      for (const r of [profile, days, costs]) if (r.error) throw r.error;
      return { profile: profile.data, days: days.data, costs: costs.data };
    },
    enabled: !!user?.id && enabled,
  });

  const run = async (request: PromiseLike<{ error: unknown }>) => {
    const { error } = await request;
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: key });
  };
  return {
    profile: query.data?.profile ?? null, days: query.data?.days ?? [], costs: query.data?.costs ?? [],
    loading: enabled && query.isPending, failed: query.isError,
    saveProfile: (p: Omit<RunProfile, "user_id">) => run(db.from("driver_profiles").upsert({ ...p, user_id: user!.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" })),
    /** O dia e os ganhos entram juntos. Se o dia já existe, troca o que estava lá. */
    saveDay: (day: DayDraft, earnings: EarningDraft[]) => run(db.rpc("save_driver_day", { _day: day, _earnings: earnings })),
    removeDay: (id: string) => run(db.from("driver_days").delete().eq("id", id)),
    receive: (ids: string[], on: string) => run(db.from("driver_earnings").update({ received_on: on }).in("id", ids)),
    addCost: (c: Omit<RunCost, "id">) => run(db.from("driver_costs").insert({ ...c, user_id: user!.id })),
    removeCost: (id: string) => run(db.from("driver_costs").delete().eq("id", id)),
  };
};

export type FuelPrice = {
  state: string; city_key: string; city: string; fuel: Fuel; avg_price: number; stations: number; first_day: string; last_day: string;
  prices: number[]; cheapest: { /** Falta nos preços gravados antes do mapa. */ id?: string; name: string; address: string; brand: string; price: number; day: string }[];
};
const WEEKLY = 60 * 60_000;
/** Preço da ANP na cidade da pessoa e no estado, para quando a cidade não é pesquisada. */
export const useFuelPrices = (state: string | null, city: string | null) => {
  const query = useQuery({
    queryKey: ["fuel_prices", state, city],
    queryFn: async () => {
      const { data, error } = await db.from("fuel_prices").select("*").eq("state", state).in("city_key", city ? [city, "*"] : ["*"]);
      if (error) throw error;
      return data as FuelPrice[];
    },
    enabled: !!state, staleTime: WEEKLY,
  });
  const rows = query.data ?? [];
  const of = (fuel: Fuel | null) => rows.find((r) => r.fuel === fuel && r.city_key === city) ?? rows.find((r) => r.fuel === fuel && r.city_key === "*") ?? null;
  return { of, loading: !!state && query.isPending };
};
/** Posição dos postos da cidade, por CNPJ. */
export const useStationSpots = (state: string, city: string) =>
  useQuery({
    queryKey: ["fuel_stations", state, city],
    queryFn: async () => {
      const { data, error } = await db.from("fuel_stations").select("id, lat, lng").eq("state", state).eq("city_key", city).not("lat", "is", null);
      if (error) throw error;
      return new Map((data as { id: string; lat: number; lng: number }[]).map((s) => [s.id, { lat: s.lat, lng: s.lng }]));
    },
    staleTime: WEEKLY,
  });
/** Cidades do estado que a ANP pesquisa. */
export const useFuelCities = (state: string | null) =>
  useQuery({
    queryKey: ["fuel_cities", state],
    queryFn: async () => {
      const { data, error } = await db.from("fuel_prices").select("city_key, city").eq("state", state).eq("fuel", "gasolina").neq("city_key", "*").order("city");
      if (error) throw error;
      return data as { city_key: string; city: string }[];
    },
    enabled: !!state, staleTime: WEEKLY,
  });
