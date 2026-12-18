import { useEffect, useRef, useState } from "react";
import type { LiveTick } from "@/lib/investments";

/**
 * Preço ao vivo de pares da Binance (ex.: BTCBRL) pelo WebSocket público, sem chave.
 * Começa com uma foto pela API REST e depois recebe cada negociação; a tela é atualizada no máximo 1x por segundo.
 */
export const useLiveCrypto = (pairs: string[], enabled = true) => {
  const [ticks, setTicks] = useState<Record<string, LiveTick>>({});
  const [connected, setConnected] = useState(false);
  const key = [...new Set(pairs.map((p) => p.toUpperCase()))].sort().join(",");
  const buffer = useRef<Record<string, LiveTick>>({});

  useEffect(() => {
    if (!enabled || !key) return;
    const list = key.split(",");
    let ws: WebSocket | null = null;
    let alive = true;
    let retry = 0;
    let retryTimer: number | undefined;

    // Foto inicial, para não esperar a primeira negociação.
    fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(list))}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: { symbol: string; lastPrice: string; priceChangePercent: string; closeTime: number }[]) => {
        if (!alive || !Array.isArray(rows)) return;
        const snap: Record<string, LiveTick> = {};
        for (const r of rows) snap[r.symbol] = { price: Number(r.lastPrice), changePct: Number(r.priceChangePercent), at: r.closeTime };
        setTicks((t) => ({ ...snap, ...t }));
      })
      .catch(() => {});

    const connect = () => {
      const streams = list.map((p) => `${p.toLowerCase()}@miniTicker`).join("/");
      ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);
      ws.onopen = () => { retry = 0; setConnected(true); };
      ws.onmessage = (ev) => {
        try {
          const d = JSON.parse(ev.data)?.data;
          if (!d?.s) return;
          const close = Number(d.c), open = Number(d.o);
          buffer.current[d.s] = { price: close, changePct: open ? ((close - open) / open) * 100 : 0, at: Number(d.E) || Date.now() };
        } catch { /* mensagem inválida */ }
      };
      ws.onclose = () => {
        setConnected(false);
        if (!alive) return;
        retry = Math.min(retry + 1, 6);
        retryTimer = window.setTimeout(connect, 1000 * 2 ** retry);
      };
      ws.onerror = () => ws?.close();
    };
    connect();

    const flush = window.setInterval(() => {
      const b = buffer.current;
      if (!Object.keys(b).length) return;
      buffer.current = {};
      setTicks((t) => ({ ...t, ...b }));
    }, 1000);

    return () => {
      alive = false;
      window.clearInterval(flush);
      window.clearTimeout(retryTimer);
      ws?.close();
    };
  }, [key, enabled]);

  return { ticks, connected };
};
