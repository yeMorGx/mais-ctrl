import { useSyncExternalStore } from "react";
import { isNativeApp } from "@/lib/native";
import { Phone, type PhoneState } from "@/lib/deviceApp";

let state: PhoneState | null = null, listening = false;
const readers = new Set<() => void>();
const put = (next: PhoneState) => { state = next; readers.forEach((r) => r()); };

/** Lê o celular de novo. */
export const refreshPhone = async () => { if (isNativeApp()) try { put(await Phone.status()); } catch { /* app sem esta parte */ } };
/** Pede algo ao celular e guarda o estado que voltou. */
export const phoneDo = async <T extends PhoneState>(job: Promise<T>) => { const next = await job; put(next); return next; };

const subscribe = (reader: () => void) => {
  readers.add(reader);
  if (!listening && isNativeApp()) {
    listening = true;
    void refreshPhone();
    void Phone.addListener("changed", put);
    // A pessoa pode ter mudado algo nos ajustes do celular.
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void refreshPhone(); });
  }
  return () => { readers.delete(reader); };
};
/** Estado do celular. Nulo fora do app Android. */
export const usePhone = () => useSyncExternalStore(subscribe, () => state);
