import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Point } from "@/lib/places";
import { blur, type Suggestion, type Want } from "../../supabase/functions/_shared/nearby";

export type { Suggestion };
/** O que procurar, e até quantos quilômetros. */
export type Choice = { want: Want; reach: number };
/** `spare`: o que já veio para a região com outras escolhas. `limited`: as buscas de hoje acabaram. */
type Answer = { state: "ready" | "searching" | "off"; day: string | null; items: Suggestion[]; spare?: Suggestion[]; limited?: boolean };

/** Sugestões da semana para a região. Vai só o ponto arredondado: cerca de 11 km, ou 1 km quando a distância escolhida é curta. `local`: prévia sem banco. */
export const useNearby = (home: Point | null, week: string, local: boolean, { want, reach }: Choice) => {
  const lat = home && blur(home.lat, reach), lng = home && blur(home.lng, reach);
  return useQuery({
    queryKey: ["place-suggestions", lat, lng, week, want, reach], enabled: !local && lat !== null, staleTime: 60 * 60_000, retry: 1,
    // A busca leva um ou dois minutos. Pergunta de novo até chegar.
    refetchInterval: (q) => (q.state.data?.state === "searching" && q.state.dataUpdateCount < 40 ? 8_000 : false),
    queryFn: async (): Promise<Answer> => {
      const { data, error } = await supabase.functions.invoke("place-suggestions", { body: { lat, lng, want, reach } });
      if (error) throw error;
      return data as Answer;
    },
  });
};
