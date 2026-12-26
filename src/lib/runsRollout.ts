import { isDemo } from "@/demo/install";

/** Quem vê o +Driver. "admins" mostra só para os administradores; "all", para todos. */
const RUNS_ROLLOUT = "all" as "admins" | "all";
/** Demonstração no computador de quem programa: mostra tudo, para testar. */
const testing = isDemo && (import.meta.env.DEV || import.meta.env.VITE_RUNS_DEMO === "1");
export const canSeeRuns = (isAdmin: boolean) => RUNS_ROLLOUT === "all" || isAdmin || testing;

/** Quem vê "Preencher com um print". Começa só com os administradores, até testar com prints de verdade. */
const PRINT_ROLLOUT = "admins" as "admins" | "all";
export const canReadPrints = (isAdmin: boolean) => PRINT_ROLLOUT === "all" || isAdmin || testing;
