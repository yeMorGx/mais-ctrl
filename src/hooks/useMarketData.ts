import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { marketRequest, type Investment, type MarketData } from "@/lib/investments";

/**
 * Cotações de ações/FIIs, dólar, índices e fatores de renda fixa (função market-quotes).
 * Pergunta a cada minuto; a função só busca nas APIs quando o valor guardado venceu.
 */
export const useMarketData = (items: Investment[], enabled: boolean, extra: { stocks?: string[]; fx?: boolean } = {}) => {
  const base = marketRequest(items);
  const req = {
    ...base,
    stocks: [...new Set([...base.stocks, ...(extra.stocks ?? [])])].sort(),
    fx: !!extra.fx,
  };
  return useQuery<MarketData>({
    queryKey: ["market-quotes", req],
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("market-quotes", { body: req });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data as MarketData;
    },
  });
};
