import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export type Novo = "conta" | "gasto" | "sonho" | "bem" | "desejo" | "lugar" | "encontro" | "data" | "compromisso";

/** O "Novo" do topo do Couple leva para a tela certa com ?novo=…; a tela abre o formulário e limpa o endereço. */
export const useNovo = (open: Partial<Record<Novo, (params: URLSearchParams) => void>>) => {
  const [params, setParams] = useSearchParams();
  const run = open[params.get("novo") as Novo];
  useEffect(() => {
    if (!run) return;
    run(params);
    const next = new URLSearchParams(params);
    next.delete("novo");
    next.delete("lugar");
    next.delete("compartilhado");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
};
