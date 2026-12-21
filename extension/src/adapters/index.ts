import type { Adapter } from "../types";
import { amazon } from "./amazon";
import { mercadolivre } from "./mercadolivre";
import { netflix } from "./netflix";
import { shopee } from "./shopee";
import { spotify } from "./spotify";

const ADAPTERS: Adapter[] = [mercadolivre, amazon, shopee, netflix, spotify];

export function adapterFor(hostname: string): Adapter | null {
  const h = hostname.toLowerCase();
  return ADAPTERS.find((a) => h === a.domain || h.endsWith("." + a.domain)) ?? null;
}
