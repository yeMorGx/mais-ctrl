import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { marketRequest, type Investment, type MarketData } from "@/lib/investments";

/** Cotações, índices e fatores de renda fixa da carteira (função market-quotes). Atualiza a cada 10 min. */
export const useMarketData = (items: Investment[], enabled: boolean) => {
  const req = marketRequest(items);
  const empty = !req.stocks.length && !req.cryptos.length && !req.fixed.length;
  return useQuery<MarketData>({
    queryKey: ["market-quotes", req],
    enabled: enabled && !empty,
    staleTime: 10 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("market-quotes", { body: req });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data as MarketData;
    },
  });
};
