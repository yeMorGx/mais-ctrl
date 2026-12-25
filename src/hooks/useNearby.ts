import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Point } from "@/lib/places";
import type { Suggestion } from "../../supabase/functions/_shared/nearby";

export type { Suggestion };
type Answer = { state: "ready" | "searching" | "off"; day: string | null; items: Suggestion[] };

/** Sugestões do dia para a região. Vai só o ponto arredondado, com cerca de 11 km. `local`: prévia sem banco. */
export const useNearby = (home: Point | null, today: string, local: boolean) => {
  const lat = home && Math.round(home.lat * 10) / 10, lng = home && Math.round(home.lng * 10) / 10;
  return useQuery({
    queryKey: ["place-suggestions", lat, lng, today], enabled: !local && lat !== null, staleTime: 60 * 60_000, retry: 1,
    // A busca do dia leva um ou dois minutos. Pergunta de novo até chegar.
    refetchInterval: (q) => (q.state.data?.state === "searching" && q.state.dataUpdateCount < 40 ? 8_000 : false),
    queryFn: async (): Promise<Answer> => {
      const { data, error } = await supabase.functions.invoke("place-suggestions", { body: { lat, lng } });
      if (error) throw error;
      return data as Answer;
    },
  });
};
