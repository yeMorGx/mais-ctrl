import { useLayoutEffect, useSyncExternalStore } from "react";
import { privacy, watchMoney } from "@/lib/privacy";

export const usePrivacy = () => ({ ...useSyncExternalStore(privacy.subscribe, privacy.get), setHidden: privacy.setHidden, setSalaryHidden: privacy.setSalaryHidden });

/** Liga o borrão na página. Usado uma vez, na moldura do painel. */
export const usePrivacyMode = () => {
  const { hidden, salaryHidden } = usePrivacy();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("hide-salary", salaryHidden);
    return () => root.classList.remove("hide-salary");
  }, [salaryHidden]);
  useLayoutEffect(() => {
    if (!hidden) return;
    const stop = watchMoney();
    document.documentElement.classList.add("hide-money");
    return () => { document.documentElement.classList.remove("hide-money"); stop(); };
  }, [hidden]);
};
