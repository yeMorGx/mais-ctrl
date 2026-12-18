import { useEffect, useState } from "react";

// Preferência da faixa de cotações: no topo de todo o painel ou só no +Invest. Fica salva neste aparelho.
const KEY = "maisctrl:ticker-hidden";
const EVENT = "maisctrl:ticker-pref";

export const isTickerHidden = () => {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
};
export const setTickerHidden = (hidden: boolean) => {
  try { hidden ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); } catch { /* modo privado */ }
  window.dispatchEvent(new Event(EVENT));
};
export const useTickerHidden = () => {
  const [hidden, setHidden] = useState(isTickerHidden);
  useEffect(() => {
    const sync = () => setHidden(isTickerHidden());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return hidden;
};
