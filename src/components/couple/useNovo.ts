import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export type Novo = "conta" | "gasto" | "sonho" | "bem" | "desejo" | "lugar" | "encontro" | "data" | "compromisso"
  | "recebimento" | "pagar" | "retirada" | "trocada" | "contrato" | "guardar";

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

/** Abre a tela numa data: ?mes=2027-01-01 em Contas, ?dia=2027-01-15 no Calendário. Lê uma vez e limpa o endereço. */
export const useDateParam = (name: "mes" | "dia", open: (date: string) => void) => {
  const [params, setParams] = useSearchParams();
  const date = params.get(name);
  useEffect(() => {
    if (!date) return;
    if (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)) open(date);
    const next = new URLSearchParams(params);
    next.delete(name);
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);
};
