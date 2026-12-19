import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";

// Renda mensal da pessoa: digitada uma vez e usada em todo lugar (Planejador 50/30/20, calculadoras).
// Fica no mesmo registro do Planejador (budgetPlanner_<usuário>) para os dois sempre mostrarem o mesmo valor.
const EVENT = "maisctrl:budget-pref";
const keyFor = (uid?: string) => (uid ? `budgetPlanner_${uid}` : "budgetPlanner");

export const readBudget = (uid?: string): Record<string, unknown> => {
  try { return JSON.parse(localStorage.getItem(keyFor(uid)) || "{}") ?? {}; } catch { return {}; }
};
/** Atualiza só os campos informados e avisa as outras telas abertas. */
export const patchBudget = (uid: string | undefined, patch: Record<string, unknown>) => {
  try { localStorage.setItem(keyFor(uid), JSON.stringify({ ...readBudget(uid), ...patch })); } catch { /* modo privado */ }
  window.dispatchEvent(new Event(EVENT));
};

export const useMonthlyIncome = (): [number, (v: number) => void] => {
  const { user } = useAuth();
  const [income, setIncomeState] = useState(() => Number(readBudget(user?.id).income) || 0);
  useEffect(() => {
    const sync = () => setIncomeState(Number(readBudget(user?.id).income) || 0);
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, [user?.id]);
  const setIncome = useCallback((v: number) => { setIncomeState(v); patchBudget(user?.id, { income: v }); }, [user?.id]);
  return [income, setIncome];
};
