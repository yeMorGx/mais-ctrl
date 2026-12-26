import { isDemo } from "@/demo/install";

/** Quem vê o espaço Negócio. "admins" mostra só para os administradores; "all", para todos. */
const BUSINESS_ROLLOUT = "admins" as "admins" | "all";
/** Demonstração no computador de quem programa: mostra tudo, para testar. */
const testing = isDemo && (import.meta.env.DEV || import.meta.env.VITE_RUNS_DEMO === "1");
export const canSeeBusiness = (isAdmin: boolean) => BUSINESS_ROLLOUT === "all" || isAdmin || testing;
