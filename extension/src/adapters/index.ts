import type { Adapter } from "../types";

// As lojas entram aqui (Tarefa 6).
const ADAPTERS: Adapter[] = [];

export function adapterFor(hostname: string): Adapter | null {
  const h = hostname.toLowerCase();
  return ADAPTERS.find((a) => h === a.domain || h.endsWith("." + a.domain)) ?? null;
}
