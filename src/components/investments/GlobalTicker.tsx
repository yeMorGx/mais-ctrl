import { useMarketData } from "@/hooks/useMarketData";
import { useLiveCrypto } from "@/hooks/useLiveCrypto";
import { WATCH_CRYPTO, WATCH_STOCKS } from "@/lib/investments";
import { MarketTicker, tickerItems } from "./MarketTicker";

/**
 * Faixa de cotações no topo do painel (+Invest). Cripto ao vivo pela Binance para todos;
 * Ibovespa, dólar, euro, ações e índices vêm da função market-quotes, que é só do +Premium.
 */
export const GlobalTicker = ({ premium, pill }: { premium: boolean; pill?: boolean }) => {
  const market = useMarketData([], premium, { stocks: ["^BVSP", ...WATCH_STOCKS], fx: true });
  const { ticks } = useLiveCrypto(WATCH_CRYPTO);
  const items = tickerItems(market.data, ticks, WATCH_CRYPTO, WATCH_STOCKS);
  return pill
    ? <MarketTicker items={items} pill ctx="ticker-invest" note="Botão direito para mostrar no topo de novo" />
    : <MarketTicker items={items} bar ctx="ticker-top" note="Botão direito para ocultar do topo" />;
};
