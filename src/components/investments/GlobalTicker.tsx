import { useMarketData } from "@/hooks/useMarketData";
import { useLiveCrypto } from "@/hooks/useLiveCrypto";
import { WATCH_CRYPTO, WATCH_STOCKS } from "@/lib/investments";
import { MarketTicker, tickerItems } from "./MarketTicker";

/**
 * Faixa de cotações no topo do painel (+Invest). Cripto ao vivo pela Binance para todos;
 * Ibovespa, dólar, euro, ações e índices vêm da função market-quotes, que é só do Premium.
 */
export const GlobalTicker = ({ premium }: { premium: boolean }) => {
  const market = useMarketData([], premium, { stocks: ["^BVSP", ...WATCH_STOCKS], fx: true });
  const { ticks, connected } = useLiveCrypto(WATCH_CRYPTO);
  const items = tickerItems(market.data, ticks, WATCH_CRYPTO, WATCH_STOCKS);
  const note = `${connected ? "Cripto ao vivo (Binance)" : "Cripto conectando…"} · Ações, Ibovespa e dólar ${market.data?.marketOpen === false ? "com o último preço (bolsa fechada)" : "com atraso de alguns minutos"}`;
  return <MarketTicker items={items} note={note} bar />;
};
